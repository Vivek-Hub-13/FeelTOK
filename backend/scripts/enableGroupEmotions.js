import "dotenv/config";
import mongoose from "mongoose";

// Additive validator update only: preserve every existing rule and all records.
export async function enableGroupEmotions(db) {
    const collection = await db.listCollections({ name: "messages" }).next();
    if (!collection?.options.validator?.$jsonSchema?.properties?.messageType) return;
    const validator = collection.options.validator;
    const schema = validator.$jsonSchema;
    if (!schema.properties.messageType.enum.includes("emotion")) schema.properties.messageType.enum.push("emotion");
    schema.properties.emotionType = { enum: [null, "love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"] };
    await db.command({ collMod: "messages", validator });
}
if (process.argv[1]?.replaceAll("\\", "/").endsWith("/enableGroupEmotions.js")) {
    try {
        await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI);
        await enableGroupEmotions(mongoose.connection.db);
        console.log("Group emotion validator enabled. No records changed.");
    } finally { await mongoose.disconnect(); }
}
