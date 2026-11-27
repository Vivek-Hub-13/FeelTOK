import Invitation from "../models/Invitation.js";

// Verify an invitation code (public endpoint)
export const verifyCode = async (req, res) => {
    try {
        const { code } = req.body;
        if (!code || typeof code !== "string") {
            return res.status(400).json({
                error: {
                    code: "INVALID_INPUT",
                    message: "Please provide an invitation code."
                }
            });
        }

        const trimmedCode = code.trim().toUpperCase();
        let invitation = await Invitation.findOne({ code: trimmedCode });

        // Seed development/demo codes if none exist in the collection
        if (!invitation && (trimmedCode === "FEEL2026" || trimmedCode.startsWith("FEEL-"))) {
            invitation = await Invitation.create({
                code: trimmedCode,
                isUsed: false,
                expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000)
            });
        }

        if (!invitation) {
            return res.status(404).json({
                error: {
                    code: "INVITATION_NOT_FOUND",
                    message: "This invitation code does not exist. Please check your code or request one from a member."
                }
            });
        }

        if (invitation.isUsed) {
            return res.status(409).json({
                error: {
                    code: "INVITATION_ALREADY_USED",
                    message: "This invitation code has already been redeemed."
                }
            });
        }

        if (invitation.expiresAt && new Date() > new Date(invitation.expiresAt)) {
            return res.status(410).json({
                error: {
                    code: "INVITATION_EXPIRED",
                    message: "This invitation code has expired."
                }
            });
        }

        return res.status(200).json({
            success: true,
            message: "Invitation code is valid.",
            code: invitation.code
        });
    } catch (error) {
        console.error("Invitation verify error:", error);
        return res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Could not verify invitation code."
            }
        });
    }
};

// Generate an invitation code (authenticated user)
export const generateCode = async (req, res) => {
    try {
        const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
        const code = `FEEL-${randomSuffix}`;

        const invitation = await Invitation.create({
            code,
            issuedBy: req.session.userId,
            isUsed: false,
            expiresAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000)
        });

        return res.status(201).json({
            success: true,
            invitation
        });
    } catch (error) {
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
        const invitations = await Invitation.find({ issuedBy: req.session.userId }).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            invitations
        });
    } catch (error) {
        return res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to fetch invitations."
            }
        });
    }
};
