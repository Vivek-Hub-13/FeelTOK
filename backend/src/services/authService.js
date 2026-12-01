import { body, validationResult } from "express-validator";
import User from "../models/User.js";
import mongoose from "mongoose";
import Invitation from "../models/Invitation.js";
import Notification from "../models/Notification.js";
import { getValidInvitation } from "./invitationService.js";
import { shouldNotifyUser } from "../config/notificationPreferences.js";

const fail = (status, code, message) => {
    throw Object.assign(new Error(message), { status, code });
};

export async function validateCredentials(input, registration = false) {
    const req = { body: input };
    const rules = [
        body("email").isString().bail().trim().isLength({ max: 254 }).isEmail(),
        body("password").isString().bail().custom((value) =>
            value.length >= (registration ? 6 : 1) && Buffer.byteLength(value, "utf8") <= 72)
    ];
    if (registration) {
        rules.push(body("displayName").isString().bail().trim().isLength({ min: 2, max: 100 }));
    }
    await Promise.all(rules.map((rule) => rule.run(req)));
    if (!validationResult(req).isEmpty()) {
        fail(400, "VALIDATION_ERROR", registration
            ? "Provide a valid email, name (2-100 characters), and password (6 characters minimum, 72 bytes maximum)."
            : "Provide a valid email and password.");
    }
    return req.body;
}

export async function registerUser(input) {
    const { email, password, displayName } = await validateCredentials(input, true);
    const invitation = await getValidInvitation(input.invitationCode);
    const normalizedEmail = email.toLowerCase();
    if (await User.findOne({ email: normalizedEmail })) {
        fail(409, "EMAIL_ALREADY_EXISTS", "An account with this email already exists.");
    }
    const passwordHash = await User.hashPassword(password);
    const userId = new mongoose.Types.ObjectId();
    // Claim before creating the user. The conditional update prevents two
    // registrations from redeeming the same code, even on standalone MongoDB.
    const claimed = await Invitation.findOneAndUpdate(
        { _id: invitation._id, isUsed: false, expiresAt: { $gt: new Date() } },
        { $set: { isUsed: true, usedBy: userId, usedAt: new Date() } },
        { returnDocument: "after" }
    );
    if (!claimed) {
        fail(409, "INVITATION_UNAVAILABLE", "This invitation has expired or has already been redeemed.");
    }
    let user;
    try {
        user = await User.create({
            _id: userId, name: displayName, displayName, email: normalizedEmail, passwordHash,
            role: "user", status: "active"
        });
    } catch (error) {
        // Release only this request's claim if account creation fails.
        await Invitation.updateOne(
            { _id: invitation._id, usedBy: userId },
            { $set: { isUsed: false, usedBy: null, usedAt: null } }
        );
        throw error;
    }
    if (claimed.issuedBy) {
        try {
            const issuer = await User.findOne({ _id: claimed.issuedBy, status: "active", role: { $in: ["user", "admin"] } })
                .select("_id notificationPreferences").lean();
            if (issuer && shouldNotifyUser(issuer, "system")) {
                await Notification.create({
                    userId: issuer._id,
                    actorId: user._id,
                    type: "system",
                    title: `${user.displayName || user.name} joined FeelTok`,
                    body: `Your invitation code ${claimed.code} was redeemed.`,
                    referenceType: "invitation",
                    referenceId: claimed._id,
                    isRead: false
                });
            }
        } catch (error) {
            console.error("Invitation notification creation failed:", error.name);
        }
    }
    return user;
}

export async function loginUser(input) {
    const { email, password } = await validateCredentials(input);
    const user = await User.findOne({ email: email.toLowerCase() }).select("+passwordHash");
    if (!user || !(await user.comparePassword(password))) {
        fail(401, "INVALID_CREDENTIALS", "Invalid email or password.");
    }
    if (user.status !== "active") fail(403, "ACCOUNT_INACTIVE", "Your account has been deactivated.");
    if (!["user", "admin"].includes(user.role)) {
        fail(403, "ACCOUNT_ROLE_INVALID", "Account role requires administrator review.");
    }
    return user;
}
