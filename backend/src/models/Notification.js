import mongoose from "mongoose";

// Matches the existing notifications collection and its MongoDB validator.
const notificationSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    actorId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    type: { type: String, enum: ["group_invite", "group_message", "emotion_received", "story_activity", "system"], required: true },
    title: { type: String, required: true },
    body: { type: String, required: true },
    referenceType: { type: String, default: null },
    referenceId: { type: mongoose.Schema.Types.ObjectId, default: null },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date, default: null }
}, { timestamps: true, versionKey: false });

export default mongoose.model("Notification", notificationSchema, "notifications");
