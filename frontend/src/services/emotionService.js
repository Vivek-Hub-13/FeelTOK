import api from "./api";
import { toDbEmotionType } from "../utils/emotionUtils";

export const createEmotion = async ({ emotionType, recipientId, message }) => {
    const res = await api.post("/emotions", { emotionType: toDbEmotionType(emotionType), recipientId, message });
    return res.data;
};

export const getMyEmotions = async (params = {}) => {
    const res = await api.get("/emotions", { params });
    return res.data;
};

export const getEmotionStats = async () => {
    const res = await api.get("/emotions/stats");
    return res.data;
};
