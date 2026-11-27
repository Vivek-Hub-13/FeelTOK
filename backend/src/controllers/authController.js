import * as authService from "../services/authService.js";
import User from "../models/User.js";

export const register = async (req, res, next) => {
    try {
        const { email, password, displayName, invitationCode } = req.body;
        const user = await authService.registerUser({ email, password, displayName, invitationCode });

        // Regenerate and establish session directly upon registration
        req.session.regenerate((err) => {
            if (err) {
                return res.status(201).json({
                    success: true,
                    user,
                    message: "User created, please log in."
                });
            }

            req.session.userId = user._id.toString();
            req.session.role = user.role;

            return res.status(201).json({
                success: true,
                user
            });
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                error: {
                    code: "EMAIL_ALREADY_EXISTS",
                    message: "An account with this email already exists."
                }
            });
        }
        res.status(error.status || 500).json({
            error: {
                code: error.code || "SERVER_ERROR",
                message: error.message || "Registration failed."
            }
        });
    }
};

export const login = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const user = await authService.loginUser({ email, password });

        // Regenerate session to prevent fixation attacks
        req.session.regenerate((err) => {
            if (err) {
                return res.status(500).json({
                    error: {
                        code: "SESSION_ERROR",
                        message: "Failed to establish secure session."
                    }
                });
            }

            req.session.userId = user._id.toString();
            req.session.role = user.role;

            res.status(200).json({
                success: true,
                user
            });
        });
    } catch (error) {
        res.status(error.status || 500).json({
            error: {
                code: error.code || "SERVER_ERROR",
                message: error.message || "Login failed."
            }
        });
    }
};

export const logout = (req, res) => {
    if (!req.session) {
        return res.status(204).send();
    }

    req.session.destroy((err) => {
        if (err) {
            return res.status(500).json({
                error: {
                    code: "LOGOUT_FAILED",
                    message: "Could not log out session."
                }
            });
        }
        res.clearCookie(process.env.SESSION_NAME || "feeltok.sid");
        return res.status(204).send();
    });
};

export const me = async (req, res) => {
    try {
        if (!req.session || !req.session.userId) {
            return res.status(401).json({
                error: {
                    code: "UNAUTHORIZED",
                    message: "Not authenticated"
                }
            });
        }

        const user = await User.findById(req.session.userId);
        if (!user || (user.status && user.status !== "active")) {
            return res.status(401).json({
                error: {
                    code: "UNAUTHORIZED",
                    message: "User account no longer valid"
                }
            });
        }

        res.status(200).json({
            success: true,
            user
        });
    } catch (error) {
        res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to fetch user session profile."
            }
        });
    }
};
