import mongoose from "mongoose";
import EmotionBlock from "../models/EmotionBlock.js";
import { EMOTION_TYPES, normalizeEmotionType } from "../config/emotions.js";

const validationError = (res, message) => res.status(400).json({
    error: { code: "VALIDATION_ERROR", message }
});
const notFoundError = (res, message) => res.status(404).json({
    error: { code: "NOT_FOUND", message }
});
const serverError = (res, message) => res.status(500).json({
    error: { code: "SERVER_ERROR", message }
});

export const getMyEmotionBlocks = async (req, res) => {
    try {
        const blocks = await EmotionBlock.find({ userId: req.user._id })
            .sort({ isPinned: -1, createdAt: -1, _id: -1 })
            .lean();
        return res.json({ success: true, blocks });
    } catch {
        return serverError(res, "Failed to load positive expressions.");
    }
};

export const createEmotionBlock = async (req, res) => {
    const input = req.body;
    if (!input || typeof input !== "object" || Array.isArray(input)) {
        return validationError(res, "Provide an emotion principle and positive expression.");
    }
    const { emotionType, expression, prompt } = input;
    if (Object.keys(input).some((key) => !["emotionType", "expression", "prompt"].includes(key))) {
        return validationError(res, "Only emotion type, prompt, and expression can be provided.");
    }

    const normalizedType = normalizeEmotionType(emotionType);
    if (!EMOTION_TYPES.includes(normalizedType)) {
        return validationError(res, "Choose one of the six Hi Six emotions.");
    }
    if (typeof expression !== "string" || !expression.trim() || expression.trim().length > 1000) {
        return validationError(res, "Expression must contain 1 to 1000 characters.");
    }
    if (prompt !== undefined && (typeof prompt !== "string" || prompt.trim().length > 300)) {
        return validationError(res, "Prompt must be 300 characters or fewer.");
    }

    try {
        const block = await EmotionBlock.create({
            userId: req.user._id,
            emotionType: normalizedType,
            prompt: typeof prompt === "string" ? prompt.trim() : "",
            expression: expression.trim(),
            isPinned: false
        });
        return res.status(201).json({ success: true, block });
    } catch {
        return serverError(res, "Failed to save positive expression.");
    }
};

export const togglePinEmotionBlock = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return validationError(res, "Invalid expression block identifier.");
    }
    try {
        const existing = await EmotionBlock.findOne({ _id: id, userId: req.user._id });
        if (!existing) {
            return notFoundError(res, "Expression block not found.");
        }
        existing.isPinned = !existing.isPinned;
        await existing.save();
        return res.json({ success: true, block: existing });
    } catch {
        return serverError(res, "Failed to update pinned state.");
    }
};

export const deleteEmotionBlock = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return validationError(res, "Invalid expression block identifier.");
    }
    try {
        const deleted = await EmotionBlock.findOneAndDelete({ _id: id, userId: req.user._id });
        if (!deleted) {
            return notFoundError(res, "Expression block not found.");
        }
        return res.json({ success: true, id });
    } catch {
        return serverError(res, "Failed to delete expression block.");
    }
};
