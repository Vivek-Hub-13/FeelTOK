import Emotion from "../models/Emotion.js";

export const createEmotion = async (req, res) => {
    try {
        const { emotionType, recipientName, message, activityDate } = req.body;
        if (!emotionType || !message) {
            return res.status(400).json({
                error: {
                    code: "VALIDATION_ERROR",
                    message: "Emotion type and message are required."
                }
            });
        }

        // Normalize thank-you to thank_you for mongo schema validation
        const normalizedType = emotionType === "thank-you" ? "thank_you" : emotionType;

        const emotion = await Emotion.create({
            userId: req.session.userId,
            emotionType: normalizedType,
            recipientName: recipientName || null,
            message: message.trim(),
            activityDate: activityDate ? new Date(activityDate) : new Date()
        });

        res.status(201).json({
            success: true,
            emotion
        });
    } catch (error) {
        console.error("Create emotion error:", error);
        res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: error.message || "Failed to record emotion."
            }
        });
    }
};

export const getMyEmotions = async (req, res) => {
    try {
        const emotions = await Emotion.find({ userId: req.session.userId })
            .sort({ createdAt: -1 })
            .limit(50);

        res.status(200).json({
            success: true,
            emotions
        });
    } catch (error) {
        res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to fetch activities."
            }
        });
    }
};

export const getEmotionStats = async (req, res) => {
    try {
        const stats = await Emotion.aggregate([
            { $match: { userId: new (req.session.userId.constructor)(req.session.userId) } },
            { $group: { _id: "$emotionType", count: { $sum: 1 } } }
        ]);

        res.status(200).json({
            success: true,
            stats
        });
    } catch (error) {
        res.status(500).json({
            error: {
                code: "SERVER_ERROR",
                message: "Failed to aggregate emotion statistics."
            }
        });
    }
};
