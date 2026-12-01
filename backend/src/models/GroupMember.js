import mongoose from "mongoose";
const schema = new mongoose.Schema({
    groupId: { type: mongoose.Schema.Types.ObjectId, ref: "Group", required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["owner", "admin", "member"], default: "member" },
    joinedAt: { type: Date, default: Date.now }
}, { versionKey: false });
schema.index({ groupId: 1, userId: 1 }, { unique: true });
export default mongoose.model("GroupMember", schema, "groupmembers");
