import "dotenv/config";
import mongoose from "mongoose";
import readline from "node:readline";
import User from "../src/models/User.js";

function askHidden(question) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY || typeof process.stdin.setRawMode !== "function") {
      reject(new Error("Run this one-time setup in an interactive VS Code terminal."));
      return;
    }

    let value = "";
    process.stdout.write(question);
    const onData = (key) => {
      if (key === "\u0003") {
        cleanup();
        reject(new Error("Setup cancelled."));
      } else if (key === "\r" || key === "\n") {
        cleanup();
        process.stdout.write("\n");
        resolve(value);
      } else if (key === "\u007f" || key === "\b") {
        value = value.slice(0, -1);
      } else if (key >= " ") {
        value += key;
      }
    };
    const cleanup = () => {
      process.stdin.setRawMode(false);
      process.stdin.pause();
      process.stdin.removeListener("data", onData);
    };
    process.stdin.setRawMode(true);
    process.stdin.setEncoding("utf8");
    process.stdin.resume();
    process.stdin.on("data", onData);
  });
}

async function main() {
  let connected = false;
  try {
    const email = (process.env.ADMIN_EMAIL || "").trim().toLowerCase();
    const mongoUri = process.env.MONGO_URI || process.env.MONGODB_URI;
    if (!email) throw new Error("ADMIN_EMAIL is missing from backend/.env.");
    if (!mongoUri) throw new Error("MONGO_URI is missing from backend/.env.");

    await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 10000 });
    connected = true;

    const existing = await User.findOne({ email }).select("email role");
    if (existing) {
      throw new Error(`An account already exists for ${email}. No changes were made. Use the existing account promotion script if this account should become admin.`);
    }

    const password = await askHidden("Create Super Admin password (minimum 6 characters): ");
    if (password.length < 6 || Buffer.byteLength(password, "utf8") > 72) {
      throw new Error("Password must be at least 6 characters and no more than 72 UTF-8 bytes.");
    }
    const confirmation = await askHidden("Confirm password: ");
    if (password !== confirmation) throw new Error("Passwords do not match.");

    const passwordHash = await User.hashPassword(password);
    await User.create({
      name: "Super Admin",
      displayName: "Super Admin",
      email,
      passwordHash,
      role: "admin",
      status: "active"
    });

    console.log(`\nSuper Admin account created successfully: ${email}`);
    console.log("The password was bcrypt-hashed before being stored in MongoDB.");
    console.log("You can now sign in through the normal FeelTOK login page.");
  } catch (error) {
    console.error("\nSuper Admin setup failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (connected) await mongoose.disconnect();
  }
}

main();
