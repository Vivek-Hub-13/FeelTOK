import api from "./api";
import { toDbEmotionType } from "../utils/emotionUtils";

export const getStories = async ({ emotionType, search } = {}) => {
    const params = {};
    if (emotionType && emotionType !== "all") {
        params.emotionType = toDbEmotionType(emotionType);
    }
    if (search && search.trim()) {
        params.search = search.trim();
    }
    const res = await api.get("/stories", { params });
    return res.data;
};

export const getStoryById = async (id) => {
    const res = await api.get(`/stories/${id}`);
    return res.data;
};
