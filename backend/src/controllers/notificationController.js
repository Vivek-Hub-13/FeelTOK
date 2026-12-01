import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import { presentNotification } from "../services/notificationService.js";

export async function getMyNotifications(req, res, next) {
    try {
        const filter = { userId: req.user._id };
        const tab = req.query.filter || "all";
        if (!["all", "unread", "hi-six"].includes(tab)) return res.status(400).json({ error: { message: "Invalid notification filter." } });
        if (tab === "unread") filter.isRead = false;
        if (tab === "hi-six") filter.type = "emotion_received";
        const rows = await Notification.find(filter).sort({ createdAt: -1, _id: -1 }).lean();
        return res.json({ success: true, notifications: await Promise.all(rows.map(presentNotification)), unreadCount: await Notification.countDocuments({ userId: req.user._id, isRead: false }) });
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
