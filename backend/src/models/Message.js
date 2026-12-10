import mongoose from "mongoose";
export const emotionTypes = ["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"];
const schema = new mongoose.Schema({
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true, maxlength: 2000 },
    moderationStatus: { type: String, enum: ["pending", "approved", "hidden"], default: "approved", index: true },
    moderationNote: { type: String, default: null, maxlength: 300 },
    messageType: { type: String, enum: ["text", "emotion"], required: true },
    emotionType: { type: String, enum: emotionTypes, default: null },
    clientMessageId: { type: String, default: null }
}, { timestamps: true, versionKey: false });
schema.index({ senderId: 1, clientMessageId: 1 }, { unique: true, partialFilterExpression: { clientMessageId: { $type: "string" } } });
export default mongoose.model("Message", schema, "messages");
