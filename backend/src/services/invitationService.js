import Invitation from "../models/Invitation.js";

const fail = (status, code, message) => {
    throw Object.assign(new Error(message), { status, code });
};

export async function getValidInvitation(code) {
    if (code === undefined || code === null || code === "") {
        fail(403, "INVITATION_REQUIRED", "A valid invitation code is required to register.");
    }
    if (typeof code !== "string" || code.trim().length === 0 || code.length > 128) {
        fail(400, "INVITATION_INVALID", "Please enter a valid invitation code.");
    }
    const invitation = await Invitation.findOne({ code: code.trim().toUpperCase() });
    if (!invitation) fail(403, "INVITATION_INVALID", "This invitation code is invalid.");
    if (invitation.isUsed) fail(409, "INVITATION_ALREADY_USED", "This invitation code has already been redeemed.");
    if (!invitation.expiresAt || invitation.expiresAt.getTime() <= Date.now()) {
        fail(410, "INVITATION_EXPIRED", "This invitation code has expired. Please request a new code.");
    }
    return invitation;
}
