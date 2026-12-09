import mongoose from "mongoose";
import Story from "../models/Story.js";
import { EMOTION_TYPES, normalizeEmotionType } from "../config/emotions.js";
import { ensureCuratedStories, serializeStory } from "../services/storyService.js";

const validationError = (res, message) => res.status(400).json({
    error: { code: "VALIDATION_ERROR", message }
});
const notFoundError = (res, message) => res.status(404).json({
    error: { code: "NOT_FOUND", message }
});
const serverError = (res, message) => res.status(500).json({
    error: { code: "SERVER_ERROR", message }
});

const escapeRegex = (value) => value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const getStories = async (req, res) => {
    try {
        await ensureCuratedStories(req.user?._id);

        const filter = { visibility: "public", isCurated: true };
        const { emotionType, search } = req.query;

        if (emotionType !== undefined && emotionType !== "" && emotionType !== "all") {
            const normalized = normalizeEmotionType(emotionType);
            if (!EMOTION_TYPES.includes(normalized)) {
                return validationError(res, "Choose one of the six Hi Six principles.");
            }
            filter.emotionType = normalized;
        }

        if (typeof search === "string" && search.trim()) {
            const pattern = new RegExp(escapeRegex(search.trim().slice(0, 100)), "i");
            filter.$or = [{ title: pattern }, { content: pattern }];
        }

        const stories = await Story.find(filter)
            .sort({ createdAt: -1, _id: -1 })
            .populate("authorId", "name displayName")
            .lean();

        return res.json({
            success: true,
            stories: stories.map((story) => serializeStory(story, false))
        });
    } catch {
        return serverError(res, "Failed to load curated stories.");
    }
};

export const getStoryById = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isObjectIdOrHexString(id)) {
        return validationError(res, "Invalid story identifier.");
    }
    try {
        await ensureCuratedStories(req.user?._id);
        const story = await Story.findOne({
            _id: id,
            visibility: "public",
            isCurated: true
        })
            .populate("authorId", "name displayName")
            .lean();

        if (!story) {
            return notFoundError(res, "Curated story not found.");
        }

        return res.json({
            success: true,
            story: serializeStory(story, true)
        });
    } catch {
        return serverError(res, "Failed to load the curated story.");
    }
};
