import Emotion from "../models/Emotion.js";
import User from "../models/User.js";
import Notification from "../models/Notification.js";
import mongoose from "mongoose";
import { deliverNotifications } from "../services/notificationService.js";
import { shouldNotifyUser } from "../config/notificationPreferences.js";
import { EMOTION_TYPES, normalizeEmotionType } from "../config/emotions.js";

const validationError = (res, message) => res.status(400).json({
    error: { code: "VALIDATION_ERROR", message }
});
const serverError = (res, message) => res.status(500).json({
    error: { code: "SERVER_ERROR", message }
});
const emotionTypes = EMOTION_TYPES;

export const createEmotion = async (req, res) => {
    const input = req.body;
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return validationError(res, "Provide an emotion and a message.");
    }
    const { emotionType, recipientId, message } = input;
    if (Object.keys(input).some((key) => !["emotionType", "recipientId", "message"].includes(key))) {
        return validationError(res, "Only emotion type, recipient ID, and message can be provided.");
    }
    const normalizedType = emotionType === "thank-you" ? "thank_you" : emotionType;
    if (typeof normalizedType !== "string" || !emotionTypes.includes(normalizedType)) {
        return validationError(res, "Choose one of the six Hi Six emotions.");
    }
    if (typeof message !== "string" || !message.trim() || message.trim().length > 1000) {
        return validationError(res, "Message must contain 1 to 1000 characters.");
    }
    if (typeof recipientId !== "string" || !mongoose.isObjectIdOrHexString(recipientId)) {
        return validationError(res, "Select a registered recipient.");
    }
    if (req.user._id.equals(recipientId)) {
        return validationError(res, "Choose another user as the recipient.");
    }
    try {
        const recipient = await User.findOne({ _id: recipientId, status: "active", role: { $in: ["user", "admin"] } })
            .select("name displayName notificationPreferences").lean();
        if (!recipient) return validationError(res, "This recipient is no longer available. Select another user.");
        const emotion = await Emotion.create({
            userId: req.user._id, emotionType: normalizedType,
            recipientId: recipient._id, recipientName: recipient.displayName || recipient.name,
            message: message.trim(), activityDate: new Date()
        });
        if (shouldNotifyUser(recipient, "emotion_received")) {
            const notificationId = new mongoose.Types.ObjectId();
            try {
                const label = normalizedType === "thank_you" ? "Thank You" : normalizedType[0].toUpperCase() + normalizedType.slice(1);
                await Notification.create({
                    _id: notificationId,
                    userId: recipient._id, actorId: req.user._id, type: "emotion_received",
                    title: `${req.user.displayName || req.user.name} sent you ${label}`,
                    body: emotion.message, referenceType: "emotion", referenceId: emotion._id, isRead: false
                });
            } catch (error) {
                // Compensate for a rejected notification write on local standalone MongoDB.
                await Notification.deleteOne({ _id: notificationId, referenceId: emotion._id });
                await Emotion.deleteOne({ _id: emotion._id, userId: req.user._id });
                throw new Error("Notification creation failed.", { cause: error });
            }
            await deliverNotifications(req.app, { _id: notificationId });
        }
        return res.status(201).json({ success: true, emotion });
    } catch (error) {
        if (error.name === "ValidationError") return validationError(res, "Invalid emotion activity.");
        return serverError(res, "Failed to send emotion. Please try again.");
    }
};

export const getMyEmotions = async (req, res) => {
    const { start, end, order, emotionType, scope } = req.query;
    let sortDirection = -1;
    if (order !== undefined) {
        if (order !== "asc" && order !== "desc") {
            return validationError(res, "Order must be 'asc' or 'desc'.");
        }
        sortDirection = order === "asc" ? 1 : -1;
    }

    const activeScope = scope ?? "sent";
    if (!["sent", "received", "all"].includes(activeScope)) {
        return validationError(res, "Scope must be 'sent', 'received', or 'all'.");
    }

    const filter = activeScope === "received"
        ? { recipientId: req.user._id }
        : activeScope === "all"
            ? { $or: [{ userId: req.user._id }, { recipientId: req.user._id }] }
            : { userId: req.user._id };
    filter.moderationStatus = { $ne: "hidden" };

    if (emotionType !== undefined && emotionType !== "" && emotionType !== "all") {
        const normalized = normalizeEmotionType(emotionType);
        if (!emotionTypes.includes(normalized)) {
            return validationError(res, "Choose one of the six Hi Six emotions.");
        }
        filter.emotionType = normalized;
    }

    if (start !== undefined || end !== undefined) {
        const validDate = (value) => typeof value === "string" &&
            /^\d{4}-\d{2}-\d{2}T/.test(value) && Number.isFinite(Date.parse(value));
        if (!validDate(start) || !validDate(end) || Date.parse(start) >= Date.parse(end)) {
            return validationError(res, "Provide valid start and end timestamps, with start before end.");
        }
        // The client converts local month boundaries to UTC, including DST.
        filter.activityDate = { $gte: new Date(start), $lt: new Date(end) };
    }
    try {
        let query = Emotion.find(filter).sort({ activityDate: sortDirection, _id: sortDirection });
        if (activeScope !== "sent") {
            query = query.populate("userId", "name displayName");
        }
        const rows = await query.lean();
        const emotions = activeScope === "sent"
            ? rows
            : rows.map((row) => {
                const isSender = String(row.userId?._id ?? row.userId) === String(req.user._id);
                const senderName = row.userId && typeof row.userId === "object"
                    ? (row.userId.displayName || row.userId.name)
                    : null;
                return {
                    ...row,
                    userId: row.userId?._id ?? row.userId,
                    senderName,
                    direction: isSender ? "sent" : "received"
                };
            });
        return res.json({ success: true, emotions });
    } catch {
        return serverError(res, "Failed to fetch activities.");
    }
};

export const getEmotionStats = async (req, res) => {
    try {
        const counts = await Emotion.aggregate([
            { $match: { userId: req.user._id, moderationStatus: { $ne: "hidden" } } },
            { $group: { _id: "$emotionType", count: { $sum: 1 } } }
        ]);
        const byType = new Map(counts.map((row) => [row._id, row.count]));
        const stats = emotionTypes.map((type) => ({ _id: type, count: byType.get(type) || 0 }));
        return res.json({
            success: true, stats,
            totalCount: stats.reduce((total, row) => total + row.count, 0),
            activeCategoryCount: stats.filter((row) => row.count > 0).length
        });
    } catch {
        return serverError(res, "Failed to aggregate emotion statistics.");
    }
};
