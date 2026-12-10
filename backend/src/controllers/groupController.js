import GroupMember from "../models/GroupMember.js";
import Message from "../models/Message.js";
import * as groups from "../services/groupService.js";
import { deliverNotifications } from "../services/notificationService.js";

export const groupError = (error, res, next) => {
    if ([400, 403, 409].includes(error.status)) return res.status(error.status).json({ error: { code: "GROUP_ERROR", message: error.message } });
    next(error);
};
export async function getGroups(req, res, next) {
    try { res.json({ groups: await groups.listGroups(req.user._id) }); } catch (error) { next(error); }
}
export async function createGroup(req, res, next) {
    try {
        const group = await groups.createGroup(req.user, req.body);
        await deliverNotifications(req.app, { type: "group_invite", referenceId: group._id });
        await req.app.get("groupRealtime")?.groupCreated(group._id);
        res.status(201).json({ group });
    } catch (error) { groupError(error, res, next); }
}
export async function getMessages(req, res, next) {
    try {
        await groups.requireMembership(req.user._id, req.params.id);
        const rows = await Message.find({ groupId: req.params.id, moderationStatus: { $ne: "hidden" } }).sort({ createdAt: 1, _id: 1 }).lean();
        const members = await GroupMember.find({ groupId: req.params.id }).populate("userId", "name displayName avatarUrl").lean();
        const senders = new Map(members.filter(member => member.userId).map(member => [member.userId._id.toString(), member.userId]));
        res.json({ messages: await Promise.all(rows.map(row => groups.serializeMessage(row, senders.get(row.senderId.toString())))), members: members.map(member => ({
            _id: member.userId?._id, displayName: member.userId?.displayName || member.userId?.name || "Former member", avatarUrl: member.userId?.avatarUrl || null
        })) });
    } catch (error) { groupError(error, res, next); }
}
export async function postMessage(req, res, next) {
    try {
        const result = await groups.sendMessage(req.user, req.params.id, req.body);
        if (!result.duplicate) {
            await req.app.get("groupRealtime")?.publish(result.message);
            await deliverNotifications(req.app, { type: "group_message", referenceId: result.message._id });
        }
        res.status(result.duplicate ? 200 : 201).json(result);
    } catch (error) { groupError(error, res, next); }
}
