import api from "./api";
import { toDbEmotionType } from "../utils/emotionUtils";

export const getEmotionBlocks = async () => {
    const res = await api.get("/emotion-blocks");
    return res.data;
};

export const createEmotionBlock = async ({ emotionType, prompt, expression }) => {
    const res = await api.post("/emotion-blocks", {
        emotionType: toDbEmotionType(emotionType),
        prompt,
        expression
    });
    return res.data;
};

export const togglePinEmotionBlock = async (id) => {
    const res = await api.patch(`/emotion-blocks/${id}/pin`);
    return res.data;
};

export const deleteEmotionBlock = async (id) => {
    const res = await api.delete(`/emotion-blocks/${id}`);
    return res.data;
};
