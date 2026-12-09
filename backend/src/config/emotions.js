export const EMOTION_TYPES = ["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"];

export const normalizeEmotionType = (value) => {
    if (typeof value !== "string") return "";
    const trimmed = value.trim();
    return trimmed === "thank-you" ? "thank_you" : trimmed;
};
