import mongoose from "mongoose";

// Matches the planned stories collection schema and MongoDB validator rules.
const storySchema = new mongoose.Schema(
    {
        authorId: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200
        },
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 10000
        },
        emotionType: {
            type: String,
            enum: ["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"],
            required: true
        },
        visibility: {
            type: String,
            enum: ["public", "hidden"],
            default: "public",
            required: true
        },
        isCurated: {
            type: Boolean,
            default: true,
            required: true
        }
    },
    {
        timestamps: true,
        versionKey: false
    }
);

storySchema.index({ visibility: 1, createdAt: -1 });
storySchema.index({ emotionType: 1, visibility: 1 });
storySchema.index({ authorId: 1, createdAt: -1 });

const Story = mongoose.model("Story", storySchema, "stories");

export default Story;
