import mongoose from "mongoose";
import User from "../models/User.js";
import Emotion from "../models/Emotion.js";
import Message from "../models/Message.js";
import Group from "../models/Group.js";

const safeUserFields = "name displayName email role status avatarUrl lastLoginAt createdAt updatedAt";

export async function getOverview(req, res, next) {
  try {
    const [totalUsers, activeUsers, suspendedUsers, totalEmotions, totalMessages, totalGroups, recentUsers, recentEmotions, pendingEmotions, pendingMessages] = await Promise.all([
      User.countDocuments(), User.countDocuments({ status: "active" }), User.countDocuments({ status: "suspended" }),
      Emotion.countDocuments({ moderationStatus: { $ne: "hidden" } }), Message.countDocuments({ moderationStatus: { $ne: "hidden" } }), Group.countDocuments(),
      User.find().select(safeUserFields).sort({ createdAt: -1 }).limit(6).lean(),
      Emotion.find().populate("userId", "name displayName").sort({ createdAt: -1 }).limit(6).lean(),
      Emotion.countDocuments({ moderationStatus: "pending" }), Message.countDocuments({ moderationStatus: "pending" })
    ]);
    res.json({ success: true, overview: { totalUsers, activeUsers, suspendedUsers, totalEmotions, totalMessages, totalGroups, pendingContent: pendingEmotions + pendingMessages, recentUsers, recentEmotions } });
  } catch (error) { next(error); }
}

export async function listUsers(req, res, next) {
  try {
    const page = Math.max(1, Number.parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, Number.parseInt(req.query.limit, 10) || 20));
    const search = typeof req.query.search === "string" ? req.query.search.trim().slice(0, 80) : "";
    const filter = {};
    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      filter.$or = [{ name: { $regex: escaped, $options: "i" } }, { displayName: { $regex: escaped, $options: "i" } }, { email: { $regex: escaped, $options: "i" } }];
    }
    const [users, total] = await Promise.all([User.find(filter).select(safeUserFields).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean(), User.countDocuments(filter)]);
    res.json({ success: true, users, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (error) { next(error); }
}

export async function updateUserStatus(req, res, next) {
  const { id } = req.params;
  const { status } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(id) || !["active", "suspended"].includes(status)) return res.status(400).json({ success: false, message: "Choose a valid account status." });
  if (String(req.user._id) === id) return res.status(400).json({ success: false, message: "You cannot change your own account status." });
  try {
    const target = await User.findById(id).select("role");
    if (!target) return res.status(404).json({ success: false, message: "User not found." });
    if (target.role === "admin") return res.status(403).json({ success: false, message: "Administrator accounts cannot be suspended from user management." });
    const user = await User.findByIdAndUpdate(id, { $set: { status } }, { new: true, runValidators: true }).select(safeUserFields);
    if (!user) return res.status(404).json({ success: false, message: "User not found." });
    res.json({ success: true, user, message: `Account ${status === "active" ? "activated" : "suspended"}.` });
  } catch (error) { next(error); }
}

export async function listContent(req, res, next) {
  try {
    const status = typeof req.query.status === "string" ? req.query.status : "all";
    const filter = status === "all" ? {} : status === "approved" ? { $or: [{ moderationStatus: "approved" }, { moderationStatus: { $exists: false } }] } : { moderationStatus: status };
    const [emotions, messages] = await Promise.all([
      Emotion.find(filter).populate("userId", "name displayName email").populate("recipientId", "name displayName").sort({ createdAt: -1 }).limit(100).lean(),
      Message.find(filter).populate("senderId", "name displayName email").populate("groupId", "name").sort({ createdAt: -1 }).limit(100).lean()
    ]);
    const content = [
      ...emotions.map(item => ({ ...item, contentType: "emotion", author: item.userId?.displayName || item.userId?.name || "Unknown user", context: item.recipientName ? `Sent to ${item.recipientName}` : "Hi Six activity", text: item.message || "" })),
      ...messages.map(item => ({ ...item, contentType: "message", author: item.senderId?.displayName || item.senderId?.name || "Unknown user", context: item.groupId?.name ? `Group: ${item.groupId.name}` : "Group message", text: item.content || "" }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
    res.json({ success: true, content });
  } catch (error) { next(error); }
}

export async function moderateContent(req, res, next) {
  const { type, id } = req.params;
  const { action, note = "" } = req.body || {};
  if (!mongoose.isObjectIdOrHexString(id) || !["emotion", "message"].includes(type) || !["approve", "hide", "pending"].includes(action) || typeof note !== "string" || note.length > 300) {
    return res.status(400).json({ success: false, message: "Invalid moderation request." });
  }
  try {
    const Model = type === "emotion" ? Emotion : Message;
    const moderationStatus = action === "approve" ? "approved" : action === "hide" ? "hidden" : "pending";
    const item = await Model.findByIdAndUpdate(id, { $set: { moderationStatus, moderationNote: note.trim() || null } }, { new: true, runValidators: true });
    if (!item) return res.status(404).json({ success: false, message: "Content not found." });
    res.json({ success: true, moderationStatus, message: `Content marked ${moderationStatus}.` });
  } catch (error) { next(error); }
}
