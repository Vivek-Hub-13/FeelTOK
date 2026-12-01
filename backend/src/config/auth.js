import jwt from "jsonwebtoken";
import { normalizeNotificationPreferences } from "./notificationPreferences.js";

export const AUTH_COOKIE = "feeltok.auth";

export function validateAuthConfig() {
    if (!process.env.JWT_SECRET || Buffer.byteLength(process.env.JWT_SECRET) < 32) {
        throw new Error("JWT_SECRET must contain at least 32 bytes.");
    }
    if (process.env.JWT_EXPIRES_IN !== "24h") throw new Error("JWT_EXPIRES_IN must be 24h.");
    const origin = new URL(process.env.CLIENT_URL);
    if (!["http:", "https:"].includes(origin.protocol) || origin.origin !== process.env.CLIENT_URL) {
        throw new Error("CLIENT_URL must be a single HTTP(S) origin without a trailing slash.");
    }
}

export const cookieOptions = () => ({
    httpOnly: true, sameSite: "lax",
    secure: process.env.NODE_ENV === "production", path: "/"
});

export function setAuthCookie(res, user) {
    const token = jwt.sign({}, process.env.JWT_SECRET, {
        subject: user._id.toString(), algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN,
        issuer: "feeltok", audience: "feeltok-web"
    });
    res.cookie(AUTH_COOKIE, token, { ...cookieOptions(), maxAge: 24 * 60 * 60 * 1000 });
}

// Explicit allowlist: never serialize credentials or internal fields.
export const publicUser = (user) => ({
    _id: user._id.toString(), id: user._id.toString(),
    name: user.name, displayName: user.displayName || user.name,
    email: user.email, bio: user.bio, personalStory: user.personalStory,
    avatarUrl: user.avatarUrl, role: user.role, status: user.status,
    notificationPreferences: normalizeNotificationPreferences(user.notificationPreferences)
});
