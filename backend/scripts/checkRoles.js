import "dotenv/config";
import mongoose from "mongoose";

// Read-only by default. --apply-schema changes only the validator, never users.
try {
    await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
    const db = mongoose.connection.db;
    const roles = await db.collection("users").aggregate([
        { $group: { _id: "$role", count: { $sum: 1 } } }
    ]).toArray();
    console.log("Existing role counts:", JSON.stringify(roles));
    if (roles.some(({ _id }) => !["user", "admin"].includes(_id))) {
        console.log("Incompatible roles require manual review. No users were changed or promoted.");
    }
    const [collection] = await db.listCollections({ name: "users" }, { nameOnly: false }).toArray();
    const validator = collection?.options?.validator;
    if (process.argv.includes("--apply-schema")) {
        if (!validator?.$jsonSchema?.properties?.role) {
            throw new Error("Unexpected validator shape; inspect it manually before changing it.");
        }
        validator.$jsonSchema.properties.role.enum = ["user", "admin"];
        await db.command({
            collMod: "users", validator,
            validationLevel: collection.options.validationLevel || "strict",
            validationAction: collection.options.validationAction || "error"
        });
        console.log("Role validator updated to user/admin. No documents were changed.");
    } else {
        console.log("Read-only inspection. Use --apply-schema to update only the role validator.");
    }
} catch (error) {
    console.error("Role inspection/migration failed:", error.name);
    process.exitCode = 1;
} finally {
    await mongoose.disconnect();
}
