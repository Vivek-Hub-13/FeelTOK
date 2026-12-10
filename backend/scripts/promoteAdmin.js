import "dotenv/config";
import mongoose from "mongoose";
import User from "../src/models/User.js";

const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
if (!email) {
  console.error("Set ADMIN_EMAIL in backend/.env to the existing account email you want to promote.");
  process.exit(1);
}
try {
  await mongoose.connect(process.env.MONGO_URI || process.env.MONGODB_URI, { serverSelectionTimeoutMS: 7000 });
  const user = await User.findOne({ email }).select("name displayName email role status");
  if (!user) throw new Error("No existing account found for ADMIN_EMAIL. Register and verify the account first.");
  user.role = "admin";
  user.status = "active";
  await user.save();
  console.log(`Administrator access enabled for ${user.email}. Sign out and sign in again.`);
} catch (error) {
  console.error("Admin setup failed:", error.message);
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
