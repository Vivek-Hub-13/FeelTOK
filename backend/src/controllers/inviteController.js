import Invitation from "../models/Invitation.js";
import { randomBytes } from "node:crypto";
import { getValidInvitation } from "../services/invitationService.js";

// Verify an invitation code (public endpoint)
export const verifyCode = async (req, res) => {
    try {
        const invitation = await getValidInvitation(req.body?.code);
        return res.json({ success: true, message: "Invitation code is valid.",
            code: invitation.code, expiresAt: invitation.expiresAt });
    } catch (error) {
        const status = error.status || 500;
        return res.status(status).json({ error: {
            code: status === 500 ? "SERVER_ERROR" : error.code,
            message: status === 500 ? "Could not verify invitation code." : error.message
        } });
    }
};

// Generate an invitation code (authenticated user)
export const generateCode = async (req, res) => {
    try {
        const randomSuffix = randomBytes(12).toString("hex").toUpperCase();
        const code = `FEEL-${randomSuffix}`;

        const invitation = await Invitation.create({
            code,
            issuedBy: req.user._id,
            isUsed: false
        });

        return res.status(201).json({
            success: true,
            invitation
        });
    } catch {
        return res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to generate invitation."
            }
        });
    }
};

// Get user's issued invitations
export const getMyInvitations = async (req, res) => {
    try {
        const invitations = await Invitation.find({ issuedBy: req.user._id }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            invitations
        });
    } catch {
        return res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to fetch invitations."
            }
        });
    }
};
