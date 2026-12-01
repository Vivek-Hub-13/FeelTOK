import mongoose from "mongoose";

const invitationSchema = new mongoose.Schema(
    {
        code: {
            type: String,
            required: true,
            unique: true,
            uppercase: true,
            trim: true
        },
        issuedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        usedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        isUsed: {
            type: Boolean,
            default: false
        },
        expiresAt: {
            type: Date,
            default: () => new Date(Date.now() + 30 * 60 * 1000) // 30 minutes
        },
        usedAt: {
            type: Date,
            default: null
        }
    },
    {
        timestamps: true
    }
);

const Invitation = mongoose.model("Invitation", invitationSchema);

export default Invitation;
