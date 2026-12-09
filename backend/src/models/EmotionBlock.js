import mongoose from "mongoose";

const emotionBlockSchema = new mongoose.Schema(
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
        prompt: {
            type: String,
            trim: true,
            default: "",
            maxlength: 300
        },
        expression: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000
        },
        isPinned: {
            type: Boolean,
            default: false
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

emotionBlockSchema.index({ userId: 1, isPinned: -1, createdAt: -1 });

const EmotionBlock = mongoose.model("EmotionBlock", emotionBlockSchema, "emotionblocks");

export default EmotionBlock;
