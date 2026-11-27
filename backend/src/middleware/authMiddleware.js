export const requireAuth = (req, res, next) => {
    if (!req.session || !req.session.userId) {
        return res.status(401).json({
            error: {
                code: "UNAUTHORIZED",
                message: "You must be signed in to perform this action."
            }
        });
    }
    next();
};

export const requireAdmin = (req, res, next) => {
    if (!req.session || !req.session.userId || req.session.role !== "admin") {
        return res.status(403).json({
            error: {
                code: "FORBIDDEN",
                message: "Administrator access required."
            }
        });
    }
    next();
};
