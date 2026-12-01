import "dotenv/config";
import { randomBytes } from "node:crypto";
import mongoose from "mongoose";
import Invitation from "../src/models/Invitation.js";

// Local developer setup only. Uses the existing invitation schema/registration flow;
// it does not create users, grant administrator privileges or bypass code validation.
try {
    const uri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!uri) throw new Error("Configure MONGO_URI in backend/.env first.");
    const target = new URL(uri);
    if (process.env.NODE_ENV === "production" || target.protocol !== "mongodb:" ||
        !["localhost", "127.0.0.1", "[::1]"].includes(target.hostname)) {
        throw new Error("This setup script only supports a local development MongoDB server.");
    }
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
    const invitation = await Invitation.create({ code: `FEEL-${randomBytes(12).toString("hex").toUpperCase()}` });
    console.log("Local invitation (single use; do not commit or share publicly):", invitation.code);
    console.log("Expires:", invitation.expiresAt.toISOString());
    console.log("Open the login page and choose Register using Invitation Code.");
} catch (error) {
    console.error("Local invitation setup failed:", error.message);
    process.exitCode = 1;
} finally { await mongoose.disconnect(); }
