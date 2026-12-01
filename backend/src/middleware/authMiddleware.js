import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import User from "../models/User.js";
import { AUTH_COOKIE, cookieOptions } from "../config/auth.js";

export async function requireAuth(req, res, next) {
    let userId;
    try {
        const token = req.cookies?.[AUTH_COOKIE];
        if (typeof token !== "string") throw new Error("Missing token");
        const payload = jwt.verify(token, process.env.JWT_SECRET, {
            algorithms: ["HS256"], issuer: "feeltok", audience: "feeltok-web"
        });
        if (!mongoose.isObjectIdOrHexString(payload.sub) || !Number.isInteger(payload.exp)) {
            throw new Error("Invalid identity or expiration");
        }
        userId = payload.sub;
    } catch {
        res.clearCookie(AUTH_COOKIE, cookieOptions());
        return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Please sign in again." } });
    }
    try {
        const user = await User.findById(userId);
        if (!user || user.status !== "active" || !["user", "admin"].includes(user.role)) {
            res.clearCookie(AUTH_COOKIE, cookieOptions());
            return res.status(401).json({ error: { code: "UNAUTHORIZED", message: "Account is unavailable." } });
        }
        req.user = user;
        next();
    } catch (error) { next(error); }
}

export function requireAdmin(req, res, next) {
    if (req.user?.role !== "admin") {
        return res.status(403).json({ error: { code: "FORBIDDEN", message: "Administrator access required." } });
    }
    next();
}
