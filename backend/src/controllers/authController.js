import * as authService from "../services/authService.js";
import { AUTH_COOKIE, cookieOptions, setAuthCookie, publicUser } from "../config/auth.js";
import { deliverNotifications } from "../services/notificationService.js";

function authError(res, error) {
    if (error.code === 11000) {
        return res.status(409).json({ error: {
            code: "EMAIL_ALREADY_EXISTS", message: "An account with this email already exists."
        } });
    }
    const status = error.status || 500;
    return res.status(status).json({ error: {
        code: status === 500 ? "SERVER_ERROR" : error.code,
        message: status === 500 ? "Authentication failed. Please try again." : error.message
    } });
}

export async function register(req, res) {
    try {
        const { email, password, displayName, invitationCode } = req.body || {};
        const user = await authService.registerUser({ email, password, displayName, invitationCode });
        await deliverNotifications(req.app, { type: "system", referenceType: "invitation", actorId: user._id });
        setAuthCookie(res, user);
        return res.status(201).json({ success: true, user: publicUser(user) });
    } catch (error) { return authError(res, error); }
}

export async function login(req, res) {
    try {
        const { email, password } = req.body || {};
        const user = await authService.loginUser({ email, password });
        setAuthCookie(res, user);
        return res.json({ success: true, user: publicUser(user) });
    } catch (error) { return authError(res, error); }
}

export function logout(req, res) {
    res.clearCookie(AUTH_COOKIE, cookieOptions());
    return res.status(204).send();
}

export function me(req, res) {
    return res.json({ success: true, user: publicUser(req.user) });
}
