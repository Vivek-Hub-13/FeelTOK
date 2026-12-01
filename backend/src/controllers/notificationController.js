import Notification from "../models/Notification.js";
import Group from "../models/Group.js";
import GroupMember from "../models/GroupMember.js";
import User from "../models/User.js";
import mongoose from "mongoose";
import { presentNotification } from "../services/notificationService.js";
import { normalizeNotificationPreferences } from "../config/notificationPreferences.js";

const PREFERENCE_BOOLEAN_FIELDS = [
    "pauseAll",
    "emotions",
    "groupMessages",
    "groupInvites",
    "invitations",
    "inAppToasts",
    "browserPush"
];
const PREFERENCE_ALLOWED_FIELDS = [...PREFERENCE_BOOLEAN_FIELDS, "mutedGroupIds"];

export async function getMyNotifications(req, res, next) {
    try {
        const filter = { userId: req.user._id };
        const tab = req.query.filter || "all";
        if (!["all", "unread", "hi-six", "groups"].includes(tab)) return res.status(400).json({ error: { message: "Invalid notification filter." } });
        if (tab === "unread") filter.isRead = false;
        if (tab === "hi-six") filter.type = "emotion_received";
        if (tab === "groups") filter.type = { $in: ["group_message", "group_invite"] };
        const rows = await Notification.find(filter).sort({ createdAt: -1, _id: -1 }).lean();
        return res.json({ success: true, notifications: await Promise.all(rows.map(presentNotification)), unreadCount: await Notification.countDocuments({ userId: req.user._id, isRead: false }) });
    } catch (error) { next(error); }
}

export async function getPreferences(req, res) {
    return res.json({
        success: true,
        preferences: normalizeNotificationPreferences(req.user.notificationPreferences)
    });
}

export async function updatePreferences(req, res, next) {
    const input = req.body;
    const invalid = (message) => res.status(400).json({ error: { code: "VALIDATION_ERROR", message } });
    if (!input || typeof input !== "object" || Array.isArray(input) || !Object.keys(input).length) {
        return invalid("Provide at least one notification preference to update.");
    }
    if (Object.keys(input).some((key) => !PREFERENCE_ALLOWED_FIELDS.includes(key))) {
        return invalid("Unsupported notification preference field.");
    }
    const current = normalizeNotificationPreferences(req.user.notificationPreferences);
    const nextPrefs = { ...current };
    for (const field of PREFERENCE_BOOLEAN_FIELDS) {
        if (Object.hasOwn(input, field)) {
            if (typeof input[field] !== "boolean") {
                return invalid(`${field} must be a boolean.`);
            }
            nextPrefs[field] = input[field];
        }
    }
    try {
        if (Object.hasOwn(input, "mutedGroupIds")) {
            if (!Array.isArray(input.mutedGroupIds) || input.mutedGroupIds.length > 200 ||
                input.mutedGroupIds.some((id) => typeof id !== "string" || !mongoose.isObjectIdOrHexString(id))) {
                return invalid("mutedGroupIds must be an array of valid group IDs.");
            }
            const uniqueIds = [...new Set(input.mutedGroupIds.map((id) => id.toLowerCase()))];
            if (uniqueIds.length) {
                const [activeGroupIds, memberGroupIds] = await Promise.all([
                    Group.find({ _id: { $in: uniqueIds }, status: "active" }).distinct("_id"),
                    GroupMember.find({ userId: req.user._id, groupId: { $in: uniqueIds } }).distinct("groupId")
                ]);
                const activeSet = new Set(activeGroupIds.map((id) => id.toString().toLowerCase()));
                const memberSet = new Set(memberGroupIds.map((id) => id.toString().toLowerCase()));
                if (uniqueIds.some((id) => !activeSet.has(id) || !memberSet.has(id))) {
                    return invalid("You can only mute active circles you belong to.");
                }
            }
            nextPrefs.mutedGroupIds = uniqueIds;
        }
        const updated = await User.findOneAndUpdate(
            { _id: req.user._id, status: "active", role: { $in: ["user", "admin"] } },
            { $set: { notificationPreferences: nextPrefs } },
            { returnDocument: "after", runValidators: true }
        );
        if (!updated) {
            return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Account is unavailable. Please sign in again." } });
        }
        const preferences = normalizeNotificationPreferences(updated.notificationPreferences);
        try {
            await req.app.get("notificationRealtime")?.preferencesUpdated(req.user.id, preferences);
        } catch { /* Synced on next fetch or reconnect. */ }
        return res.json({ success: true, preferences });
    } catch (error) { next(error); }
}

export async function getUnreadCount(req, res, next) {
    try { res.json({ unreadCount: await Notification.countDocuments({ userId: req.user._id, isRead: false }) }); }
    catch (error) { next(error); }
}

export async function markRead(req, res, next) {
    try {
        const ids = req.params.id ? [req.params.id] : req.body?.ids;
        if (!Array.isArray(ids) || !ids.length || ids.length > 1000 || ids.some(id => typeof id !== "string" || !mongoose.isObjectIdOrHexString(id))) return res.status(400).json({ error: { message: "Provide valid notification IDs." } });
        const owned = await Notification.find({ _id: { $in: ids }, userId: req.user._id }).select("_id").lean();
        if (owned.length !== new Set(ids.map(id => id.toLowerCase())).size) return res.status(404).json({ error: { message: "Notification not found." } });
        await updateRead(req, res, owned.map(row => row._id));
    } catch (error) { next(error); }
}
export async function markAllRead(req, res, next) {
    try {
        const ids = await Notification.find({ userId: req.user._id, isRead: false }).distinct("_id");
        await updateRead(req, res, ids);
    } catch (error) { next(error); }
}
async function updateRead(req, res, ids) {
    const readAt = new Date();
    await Notification.updateMany({ _id: { $in: ids }, userId: req.user._id, isRead: false }, { $set: { isRead: true, readAt } });
    const result = { ids: ids.map(String), readAt, unreadCount: await Notification.countDocuments({ userId: req.user._id, isRead: false }) };
    try { await req.app.get("notificationRealtime")?.read(req.user.id, result); }
    catch { /* The persisted state will be restored on reconnect. */ }
    res.json(result);
}
