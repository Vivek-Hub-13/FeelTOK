import mongoose from "mongoose";
const schema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 100 },
    description: { type: String, default: null, maxlength: 1000 },
    createdBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    avatarUrl: { type: String, default: null },
    status: { type: String, enum: ["active", "archived"], default: "active" }
}, { timestamps: true, versionKey: false });
export default mongoose.model("Group", schema, "groups");
