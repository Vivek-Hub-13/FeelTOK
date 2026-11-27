import api from "./api";

export const createEmotion = async ({ emotionType, recipientName, message, activityDate }) => {
    const res = await api.post("/emotions", { emotionType, recipientName, message, activityDate });
    return res.data;
};

export const getMyEmotions = async () => {
    const res = await api.get("/emotions");
    return res.data;
};

export const getEmotionStats = async () => {
    const res = await api.get("/emotions/stats");
    return res.data;
};
