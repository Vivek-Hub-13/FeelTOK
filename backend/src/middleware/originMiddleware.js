// Require the exact configured browser origin on every write, including login.
// API clients must also send Origin; absent/null origins fail closed.
export function requireTrustedOrigin(req, res, next) {
    if (!["GET", "HEAD", "OPTIONS"].includes(req.method) &&
        (req.get("Origin") !== process.env.CLIENT_URL || req.get("Sec-Fetch-Site") === "cross-site")) {
        return res.status(403).json({ error: {
            code: "UNTRUSTED_ORIGIN", message: "Request origin is not trusted."
        } });
    }
    next();
}
