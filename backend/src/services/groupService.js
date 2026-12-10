import mongoose from "mongoose";
import Group from "../models/Group.js";
import GroupMember from "../models/GroupMember.js";
import Message, { emotionTypes } from "../models/Message.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import { shouldNotifyUser } from "../config/notificationPreferences.js";

export function fail(status, message) { throw Object.assign(new Error(message), { status }); }
export async function requireMembership(userId, groupId) {
    if (!mongoose.isObjectIdOrHexString(groupId)) fail(400, "Invalid group ID.");
    const [group, membership] = await Promise.all([
        Group.findOne({ _id: groupId, status: "active" }).lean(),
        GroupMember.exists({ groupId, userId })
    ]);
    if (!group || !membership) fail(403, "Group access denied.");
    return group;
}
export const serializeMessage = async (message, knownSender) => {
    const row = message.toObject ? message.toObject() : message;
    const sender = knownSender || await User.findById(row.senderId).select("name displayName avatarUrl").lean();
    return { ...row, sender: sender ? { _id: sender._id, displayName: sender.displayName || sender.name, avatarUrl: sender.avatarUrl } : { displayName: "Former member" } };
};
export async function listGroups(userId) {
    const ids = await GroupMember.find({ userId }).distinct("groupId");
    const groups = await Group.find({ _id: { $in: ids }, status: "active" }).lean();
    const rows = await Promise.all(groups.map(async group => ({
        ...group,
        memberCount: await GroupMember.countDocuments({ groupId: group._id }),
        latestMessage: await Message.findOne({ groupId: group._id, moderationStatus: { $ne: "hidden" } }).sort({ createdAt: -1, _id: -1 }).lean()
    })));
    return rows.sort((a, b) => new Date(b.latestMessage?.createdAt || b.createdAt) - new Date(a.latestMessage?.createdAt || a.createdAt));
}
export async function createGroup(user, data) {
    if (!data || Object.keys(data).some(key => !["name", "description", "memberIds"].includes(key))) fail(400, "Invalid group fields.");
    if (typeof data.name !== "string" || data.name.trim().length < 2 || data.name.trim().length > 100) fail(400, "Group name must contain 2–100 characters.");
    if (data.description != null && (typeof data.description !== "string" || data.description.length > 1000)) fail(400, "Description must be at most 1000 characters.");
    if (!Array.isArray(data.memberIds) || !data.memberIds.length || data.memberIds.length > 50 || data.memberIds.some(id => typeof id !== "string" || !mongoose.isObjectIdOrHexString(id))) fail(400, "Select 1–50 registered members.");
    const ids = [...new Set(data.memberIds.map(id => id.toLowerCase()))].filter(id => id !== user.id);
    const invitedUsers = ids.length
        ? await User.find({ _id: { $in: ids }, status: "active", role: { $in: ["user", "admin"] } }).select("_id notificationPreferences").lean()
        : [];
    if (!ids.length || invitedUsers.length !== ids.length) fail(400, "One or more selected members are unavailable.");
    const group = new Group({ name: data.name.trim(), description: data.description?.trim() || null, createdBy: user._id });
    try {
        await group.save();
        await GroupMember.insertMany([ { groupId: group._id, userId: user._id, role: "owner" }, ...ids.map(userId => ({ groupId: group._id, userId, role: "member" })) ]);
        const notifiableIds = invitedUsers
            .filter(member => shouldNotifyUser(member, "group_invite", { groupId: group._id }))
            .map(member => member._id);
        if (notifiableIds.length) {
            await Notification.insertMany(notifiableIds.map(userId => ({ userId, actorId: user._id, type: "group_invite", title: `You have been added to ${group.name}.`, body: group.description || "Open your new group conversation.", referenceType: "group", referenceId: group._id })));
        }
    } catch (error) {
        await Notification.deleteMany({ type: "group_invite", referenceId: group._id });
        await GroupMember.deleteMany({ groupId: group._id });
        await Group.deleteOne({ _id: group._id });
        throw error;
    }
    return { ...group.toObject(), memberCount: ids.length + 1, latestMessage: null };
}
export async function sendMessage(user, groupId, data) {
    const group = await requireMembership(user._id, groupId);
    if (!data || Object.keys(data).some(key => !["content", "messageType", "emotionType", "clientMessageId"].includes(key))) fail(400, "Invalid message fields.");
    const type = data.messageType || "text";
    if (!["text", "emotion"].includes(type)) fail(400, "Invalid message type.");
    if (typeof data.clientMessageId !== "string" || !/^[\w-]{8,100}$/.test(data.clientMessageId)) fail(400, "A valid client message ID is required.");
    if (type === "text" && (typeof data.content !== "string" || !data.content.trim() || data.content.length > 2000 || data.emotionType != null)) fail(400, "Message must contain 1–2000 characters.");
    if (type === "emotion" && (!emotionTypes.includes(data.emotionType) || data.content != null)) fail(400, "Select a valid Hi Six emotion.");
    const checkRetry = saved => {
        const content = type === "text" ? data.content.trim() : data.emotionType.replace("_", " ");
        if (!saved || saved.groupId.toString() !== groupId.toString().toLowerCase() || saved.messageType !== type || saved.content !== content || (saved.emotionType || null) !== (data.emotionType || null)) fail(409, "Message ID already used for a different message.");
    };
    const existing = await Message.findOne({ senderId: user._id, clientMessageId: data.clientMessageId });
    if (existing) {
        checkRetry(existing);
        return { message: await serializeMessage(existing), duplicate: true };
    }
    const message = new Message({ groupId, senderId: user._id, clientMessageId: data.clientMessageId, messageType: type,
        content: type === "text" ? data.content.trim() : data.emotionType.replace("_", " "), emotionType: type === "emotion" ? data.emotionType : null });
    try { await message.save(); } catch (error) {
        if (error.code === 11000) {
            const saved = await Message.findOne({ senderId: user._id, clientMessageId: data.clientMessageId });
            checkRetry(saved);
            return { message: await serializeMessage(saved), duplicate: true };
        }
        throw error;
    }
    try {
        const memberIds = await GroupMember.find({ groupId, userId: { $ne: user._id } }).distinct("userId");
        const recipients = await User.find({ _id: { $in: memberIds }, status: "active", role: { $in: ["user", "admin"] } }).select("_id notificationPreferences").lean();
        const notifiable = recipients.filter(recipient => shouldNotifyUser(recipient, "group_message", { groupId }));
        if (notifiable.length) {
            await Notification.insertMany(notifiable.map(recipient => ({ userId: recipient._id, actorId: user._id, type: "group_message", title: `${user.displayName || user.name} in ${group.name}`, body: message.content, referenceType: "message", referenceId: message._id })));
        }
    } catch (error) {
        await Notification.deleteMany({ referenceId: message._id, type: "group_message" });
        await Message.deleteOne({ _id: message._id });
        throw error;
    }
    return { message: await serializeMessage(message), duplicate: false };
}
