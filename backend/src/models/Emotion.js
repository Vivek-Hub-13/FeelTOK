import mongoose from "mongoose";

const emotionSchema = new mongoose.Schema(
    {
        userId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
            index: true
        },
        emotionType: {
            type: String,
            enum: ["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"],
            required: true
        },
        recipientId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            default: null
        },
        recipientName: {
            type: String,
            default: null
        },
        moderationStatus: { type: String, enum: ["pending", "approved", "hidden"], default: "approved", index: true },
        moderationNote: { type: String, default: null, maxlength: 300 },
        message: {
            type: String,
            required: true,
            maxlength: 1000
        },
        activityDate: {
            type: Date,
            required: true,
            default: () => new Date()
        }
    },
    {
        timestamps: true
    }
);

emotionSchema.index({ userId: 1, activityDate: -1 });
emotionSchema.index({ recipientId: 1, activityDate: -1 });

const Emotion = mongoose.model("Emotion", emotionSchema);

export default Emotion;
