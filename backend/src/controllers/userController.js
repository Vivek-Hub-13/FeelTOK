import User from "../models/User.js";
import { publicUser } from "../config/auth.js";

export async function searchUsers(req, res, next) {
    const query = req.query.q;
    if (typeof query !== "string" || query.length > 100) {
        return res.status(400).json({ error: { code: "VALIDATION_ERROR", message: "Provide a search query of at most 100 characters." } });
    }
    const term = query.trim();
    if (term.length < 2) return res.json({ success: true, users: [] });
    const special = new Set([".", "*", "+", "?", "^", "$", "{", "}", "(", ")", "|", "[", "]", "\\"]);
    const pattern = Array.from(term, (char) => special.has(char) ? "\\" + char : char).join("");
    try {
        const users = await User.find({
            _id: { $ne: req.user._id }, status: "active", role: { $in: ["user", "admin"] },
            $or: [{ displayName: { $regex: pattern, $options: "i" } }, { name: { $regex: pattern, $options: "i" } }]
        }).select("name displayName avatarUrl").sort({ displayName: 1, name: 1, _id: 1 }).limit(10).lean();
        return res.json({ success: true, users: users.map((user) => ({
            _id: user._id, displayName: user.displayName || user.name, avatarUrl: user.avatarUrl || null
        })) });
    } catch (error) { next(error); }
}

export async function updateProfile(req, res, next) {
    const input = req.body;
    const limits = { displayName: 100, bio: 500, personalStory: 5000 };
    const invalid = (message) => res.status(400).json({
        error: { code: "VALIDATION_ERROR", message }
    });

    if (!input || typeof input !== "object" || Array.isArray(input) || !Object.keys(input).length) {
        return invalid("Provide at least one profile field to update.");
    }
    if (Object.keys(input).some((key) => !Object.hasOwn(limits, key))) {
        return invalid("Only display name, bio, and personal story can be edited.");
    }

    const updates = {};
    for (const [field, value] of Object.entries(input)) {
        if (field !== "displayName" && value === null) {
            updates[field] = null;
            continue;
        }
        if (typeof value !== "string") return invalid("Profile fields must be text.");
        const trimmed = value.trim();
        if (trimmed.length > limits[field]) {
            return invalid(`${field} must be at most ${limits[field]} characters.`);
        }
        if (field === "displayName" && trimmed.length < 2) {
            return invalid("Display name must contain 2 to 100 characters.");
        }
        updates[field] = trimmed || null;
    }
    // Both existing name fields describe the same display name.
    if (updates.displayName) updates.name = updates.displayName;

    try {
        const user = await User.findOneAndUpdate(
            { _id: req.user._id, status: "active", role: { $in: ["user", "admin"] } },
            { $set: updates },
            { returnDocument: "after", runValidators: true }
        );
        if (!user) {
            return res.status(401).json({ error: {
                code: "UNAUTHORIZED", message: "Account is unavailable. Please sign in again."
            } });
        }
        return res.json({ success: true, user: publicUser(user) });
    } catch (error) {
        next(error);
    }
}
