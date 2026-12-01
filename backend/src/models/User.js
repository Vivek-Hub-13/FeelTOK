import mongoose from "mongoose";
import bcrypt from "bcrypt";

const userSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: [true, "Name is required"],
            trim: true
        },
        displayName: {
            type: String,
            trim: true
        },
        email: {
            type: String,
            required: [true, "Email is required"],
            unique: true,
            lowercase: true,
            trim: true
        },
        passwordHash: {
            type: String,
            select: false,
            required: [true, "Password is required"]
        },
        bio: {
            type: String,
            default: null
        },
        personalStory: {
            type: String,
            default: null
        },
        avatarUrl: {
            type: String,
            default: null
        },
        role: {
            type: String,
            enum: ["user", "admin"],
            default: "user"
        },
        status: {
            type: String,
            enum: ["active", "suspended"],
            default: "active"
        },
        lastLoginAt: {
            type: Date,
            default: null
        },
        notificationPreferences: {
            pauseAll: { type: Boolean, default: false },
            emotions: { type: Boolean, default: true },
            groupMessages: { type: Boolean, default: true },
            groupInvites: { type: Boolean, default: true },
            invitations: { type: Boolean, default: true },
            inAppToasts: { type: Boolean, default: true },
            browserPush: { type: Boolean, default: false },
            mutedGroupIds: [{ type: mongoose.Schema.Types.ObjectId, ref: "Group" }]
        }
    },
    {
        timestamps: true,
        toJSON: {
            virtuals: true,
            transform: (doc, ret) => {
                delete ret.passwordHash;
                delete ret.__v;
                if (!ret.displayName) {
                    ret.displayName = ret.name;
                }
                return ret;
            }
        }
    }
);

// Method to verify password
userSchema.methods.comparePassword = async function (plainPassword) {
    return bcrypt.compare(plainPassword, this.passwordHash);
};

// Static method to hash password
userSchema.statics.hashPassword = async function (plainPassword) {
    const saltRounds = 10;
    return bcrypt.hash(plainPassword, saltRounds);
};

const User = mongoose.model("User", userSchema);

export default User;
