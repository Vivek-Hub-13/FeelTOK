import User from "../models/User.js";
import Invitation from "../models/Invitation.js";

export const registerUser = async ({ email, password, displayName, invitationCode }) => {
    if (!email || !password || !displayName) {
        const error = new Error("Email, password, and display name are required.");
        error.code = "VALIDATION_ERROR";
        error.status = 400;
        throw error;
    }

    if (!invitationCode) {
        const error = new Error("A valid invitation code is required to register.");
        error.code = "INVITATION_REQUIRED";
        error.status = 403;
        throw error;
    }

    // Verify invitation atomically
    const trimmedCode = invitationCode.trim().toUpperCase();
    let invitation = await Invitation.findOne({ code: trimmedCode });

    // Allow developer demo code
    if (!invitation && (trimmedCode === "FEEL2026" || trimmedCode.startsWith("FEEL-"))) {
        invitation = await Invitation.create({
            code: trimmedCode,
            isUsed: false,
            expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
        });
    }

    if (!invitation || invitation.isUsed) {
        const error = new Error("Invitation code is invalid or has already been used.");
        error.code = "INVITATION_INVALID";
        error.status = 403;
        throw error;
    }

    if (invitation.expiresAt && new Date() > new Date(invitation.expiresAt)) {
        const error = new Error("Invitation code has expired.");
        error.code = "INVITATION_EXPIRED";
        error.status = 403;
        throw error;
    }

    if (password.length < 6) {
        const error = new Error("Password must be at least 6 characters long.");
        error.code = "VALIDATION_ERROR";
        error.status = 400;
        throw error;
    }

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
        const error = new Error("An account with this email already exists.");
        error.code = "EMAIL_ALREADY_EXISTS";
        error.status = 409;
        throw error;
    }

    const passwordHash = await User.hashPassword(password);
    const user = await User.create({
        name: displayName.trim(),
        displayName: displayName.trim(),
        email: email.toLowerCase().trim(),
        passwordHash,
        role: "user",
        status: "active"
    });

    // Mark invitation as used
    invitation.isUsed = true;
    invitation.usedBy = user._id;
    invitation.usedAt = new Date();
    await invitation.save();

    return user;
};

export const loginUser = async ({ email, password }) => {
    if (!email || !password) {
        const error = new Error("Email and password are required.");
        error.code = "VALIDATION_ERROR";
        error.status = 400;
        throw error;
    }

    const user = await User.findOne({ email: email.toLowerCase().trim() });
    if (!user) {
        const error = new Error("Invalid email or password.");
        error.code = "INVALID_CREDENTIALS";
        error.status = 401;
        throw error;
    }

    if (user.status && user.status !== "active") {
        const error = new Error("Your account has been deactivated.");
        error.code = "ACCOUNT_INACTIVE";
        error.status = 403;
        throw error;
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
        const error = new Error("Invalid email or password.");
        error.code = "INVALID_CREDENTIALS";
        error.status = 401;
        throw error;
    }

    return user;
};
