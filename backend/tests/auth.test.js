import { jest, beforeAll, afterAll, describe, test, expect } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "test-only-secret-that-is-longer-than-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";

const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const { requireAuth, requireAdmin } = await import("../src/middleware/authMiddleware.js");
const { AUTH_COOKIE, cookieOptions, validateAuthConfig } = await import("../src/config/auth.js");

// Test-only route: no administrator feature is added to the application.
app.get("/__test/admin", requireAuth, requireAdmin, (req, res) => res.json({ success: true }));
const runId = randomUUID();
const email = `auth-${runId}@example.com`;
const password = "Password123!";
const credentials = { email, password, displayName: "Auth Test" };
const createdIds = [];
const invitationIds = [];
const { default: Invitation } = await import("../src/models/Invitation.js");
const registerWithInvite = async (data) => {
    const invitation = await Invitation.create({code: randomUUID()});
    invitationIds.push(invitation._id);
    return post("/api/auth/register", {...data, invitationCode: invitation.code});
};
let cookie;
let userId;

const post = (path, data, client = request(app)) =>
    client.post(path).set("Origin", process.env.CLIENT_URL).send(data);
const cookieFrom = (res) => res.headers["set-cookie"][0].split(";")[0];
const signed = (sub, options = {}) => jwt.sign({}, process.env.JWT_SECRET, {
    subject: sub, issuer: "feeltok", audience: "feeltok-web",
    expiresIn: "24h", ...options
});
const getWith = (token) => request(app).get("/api/auth/me").set("Cookie", `${AUTH_COOKIE}=${token}`);

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, {
        // Always override the URI's database: never test against the application DB.
        dbName: "FeelTOK_auth_test", serverSelectionTimeoutMS: 5000
    });
    await Promise.all([User.init(), Invitation.init()]);
});
afterAll(async () => {
    jest.restoreAllMocks();
    if (mongoose.connection.readyState === 1) {
        await User.deleteMany({ _id: { $in: createdIds } });
        await Invitation.deleteMany({ _id: { $in: invitationIds } });
    }
    await mongoose.disconnect();
});

describe("JWT cookie authentication", () => {
    test("registers with an invitation; hashes password; ignores privilege escalation fields", async () => {
        const res = await registerWithInvite({
            ...credentials, role: "admin", status: "active", passwordHash: "attacker-value"
        });
        expect(res.status).toBe(201);
        userId = res.body.user._id;
        createdIds.push(userId);
        cookie = cookieFrom(res);
        expect(res.body.user.role).toBe("user");
        expect(res.body.user.email).toBe(email);
        expect(res.body.user.passwordHash).toBeUndefined();
        expect(res.body.user.password).toBeUndefined();
        expect(res.body.token).toBeUndefined();
        expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/);
        expect(res.headers["set-cookie"][0]).toMatch(/SameSite=Lax/);
        expect(res.headers["set-cookie"][0]).toMatch(/Path=\//);
        expect(res.headers["set-cookie"][0]).toMatch(/Max-Age=86400/);
        expect(res.headers["set-cookie"][0]).not.toMatch(/Secure/);
        const payload = jwt.verify(cookie.split("=")[1], process.env.JWT_SECRET);
        expect(payload.exp - payload.iat).toBe(86400);
        expect(payload.role).toBeUndefined();
        const stored = await User.findById(userId).select("+passwordHash");
        expect(stored.passwordHash).not.toBe(password);
        expect(await stored.comparePassword(password)).toBe(true);
    });

    test("rejects duplicate email case-insensitively", async () => {
        const res = await registerWithInvite({ ...credentials, email: email.toUpperCase() });
        expect(res.status).toBe(409);
    });

    test.each([
        {}, { ...credentials, email: "bad" }, { ...credentials, email: {} },
        { ...credentials, password: [] }, { ...credentials, password: "short" },
        { ...credentials, password: "x".repeat(73) },
        { ...credentials, displayName: "  " }, { ...credentials, displayName: {} },
        { ...credentials, displayName: "x".repeat(101) }
    ])("rejects invalid registration input %j", async (data) => {
        expect((await post("/api/auth/register", data)).status).toBe(400);
    });

    test("handles a concurrent duplicate index error without exposing internals", async () => {
        const spy = jest.spyOn(User, "create").mockRejectedValueOnce(Object.assign(new Error("database details"), { code: 11000 }));
        const res = await registerWithInvite({ ...credentials, email: `other-${runId}@example.com` });
        expect(res.status).toBe(409);
        expect(res.text).not.toContain("database details");
        spy.mockRestore();
    });

    test("logs in and restores identity on repeated current-user requests (refresh)", async () => {
        const res = await post("/api/auth/login", { email, password });
        expect(res.status).toBe(200);
        expect(res.body.user.passwordHash).toBeUndefined();
        expect(res.body.token).toBeUndefined();
        cookie = cookieFrom(res);
        for (let i = 0; i < 2; i++) {
            const me = await request(app).get("/api/auth/me").set("Cookie", cookie);
            expect(me.status).toBe(200);
            expect(me.body.user._id).toBe(userId);
            expect(me.body.user.passwordHash).toBeUndefined();
            expect(me.headers["cache-control"]).toBe("no-store");
        }
    });

    test("rejects wrong passwords and unknown emails", async () => {
        expect((await post("/api/auth/login", { email, password: "wrongpassword" })).status).toBe(401);
        expect((await post("/api/auth/login", { email: "missing@example.com", password })).status).toBe(401);
    });

    test.each([{}, { email: {}, password }, { email, password: [] }])("validates login input %j", async (data) => {
        expect((await post("/api/auth/login", data)).status).toBe(400);
    });

    test("rejects inactive accounts both at login and on an existing JWT", async () => {
        await User.updateOne({ _id: userId }, { $set: { status: "suspended" } });
        expect((await post("/api/auth/login", { email, password })).status).toBe(403);
        expect((await request(app).get("/api/auth/me").set("Cookie", cookie)).status).toBe(401);
        await User.updateOne({ _id: userId }, { $set: { status: "active" } });
    });

    test("protects existing emotion and invitation endpoints", async () => {
        expect((await request(app).get("/api/emotions")).status).toBe(401);
        expect((await request(app).get("/api/invitations/my")).status).toBe(401);
        expect((await request(app).get("/api/emotions").set("Cookie", cookie)).status).toBe(200);
        expect((await request(app).get("/api/emotions/stats").set("Cookie", cookie)).status).toBe(200);
        expect((await request(app).get("/api/invitations/my").set("Cookie", cookie)).status).toBe(200);
    });

    test("rejects missing, malformed, tampered, expired, unsigned and wrong-audience JWTs", async () => {
        expect((await request(app).get("/api/auth/me")).status).toBe(401);
        for (const token of [
            "invalid", signed(userId) + "tampered",
            signed(userId, { expiresIn: -1 }),
            signed(userId, { algorithm: "none" }),
            signed(userId, { audience: "other" }),
            signed("not-an-object-id")
        ]) {
            expect((await getWith(token)).status).toBe(401);
        }
        const noExpiry = jwt.sign({ sub: userId, iss: "feeltok", aud: "feeltok-web" }, process.env.JWT_SECRET);
        expect((await getWith(noExpiry)).status).toBe(401);
    });

    test("rejects deleted users", async () => {
        expect((await getWith(signed(new mongoose.Types.ObjectId().toString()))).status).toBe(401);
    });

    test("enforces live admin role and ignores forged token role claims", async () => {
        expect((await request(app).get("/__test/admin")).status).toBe(401);
        expect((await request(app).get("/__test/admin").set("Cookie", cookie)).status).toBe(403);
        const forgedRole = jwt.sign({ role: "admin" }, process.env.JWT_SECRET, {
            subject: userId, issuer: "feeltok", audience: "feeltok-web", expiresIn: "24h"
        });
        expect((await request(app).get("/__test/admin").set("Cookie", `${AUTH_COOKIE}=${forgedRole}`)).status).toBe(403);
        // Only this isolated test user is assigned admin, then immediately reverted.
        await User.updateOne({ _id: userId }, { $set: { role: "admin" } }, { runValidators: true });
        expect((await request(app).get("/__test/admin").set("Cookie", cookie)).status).toBe(200);
        await User.updateOne({ _id: userId }, { $set: { role: "user" } });
        expect((await request(app).get("/__test/admin").set("Cookie", cookie)).status).toBe(403);
    });

    test("rejects legacy roles without promoting accounts", async () => {
        await User.collection.updateOne({ _id: new mongoose.Types.ObjectId(userId) }, { $set: { role: "super_admin" } });
        expect((await post("/api/auth/login", { email, password })).status).toBe(403);
        expect((await request(app).get("/api/auth/me").set("Cookie", cookie)).status).toBe(401);
        await User.collection.updateOne({ _id: new mongoose.Types.ObjectId(userId) }, { $set: { role: "user" } });
    });

    test("rejects untrusted, absent, null, and deceptive write origins", async () => {
        for (const origin of ["https://evil.example", "null", "http://localhost:5173.evil.example"]) {
            expect((await request(app).post("/api/auth/login").set("Origin", origin).send({ email, password })).status).toBe(403);
            expect((await request(app).post("/api/auth/logout").set("Origin", origin).set("Cookie", cookie)).status).toBe(403);
        }
        expect((await request(app).post("/api/auth/login").send({ email, password })).status).toBe(403);
        expect((await post("/api/auth/login", { email, password }).set("Sec-Fetch-Site", "cross-site")).status).toBe(403);
        const cors = await request(app).get("/api/health").set("Origin", process.env.CLIENT_URL);
        expect(cors.headers["access-control-allow-origin"]).toBe(process.env.CLIENT_URL);
        expect(cors.headers["access-control-allow-credentials"]).toBe("true");
        const evil = await request(app).get("/api/health").set("Origin", "https://evil.example");
        expect(evil.headers["access-control-allow-origin"]).not.toBe("https://evil.example");
    });

    test("logs out by clearing matching cookie; browser cookie jar loses protected access", async () => {
        const agent = request.agent(app);
        const login = await post("/api/auth/login", { email, password }, agent);
        expect(login.status).toBe(200);
        expect((await agent.get("/api/auth/me")).status).toBe(200);
        const res = await post("/api/auth/logout", {}, agent);
        expect(res.status).toBe(204);
        expect(res.headers["set-cookie"][0]).toMatch(/feeltok.auth=;/);
        expect(res.headers["set-cookie"][0]).toMatch(/HttpOnly/);
        expect(res.headers["set-cookie"][0]).toMatch(/SameSite=Lax/);
        expect(res.headers["set-cookie"][0]).toMatch(/Path=\//);
        expect((await agent.get("/api/auth/me")).status).toBe(401);
        expect((await agent.get("/api/emotions")).status).toBe(401);
        expect((await post("/api/auth/logout", {}, agent)).status).toBe(204);
    });

    test("clears expired cookies on logout and uses Secure only in production", async () => {
        const res = await post("/api/auth/logout", {}).set("Cookie", `${AUTH_COOKIE}=${signed(userId, { expiresIn: -1 })}`);
        expect(res.status).toBe(204);
        process.env.NODE_ENV = "production";
        expect(cookieOptions().secure).toBe(true);
        const login = await post("/api/auth/login", { email, password });
        expect(login.headers["set-cookie"][0]).toMatch(/Secure/);
        process.env.NODE_ENV = "test";
        expect(cookieOptions().secure).toBe(false);
    });

    test("fails closed for missing secrets or a non-MVP expiration", () => {
        const secret = process.env.JWT_SECRET;
        process.env.JWT_SECRET = "weak";
        expect(validateAuthConfig).toThrow();
        process.env.JWT_SECRET = secret;
        process.env.JWT_EXPIRES_IN = "7d";
        expect(validateAuthConfig).toThrow();
        process.env.JWT_EXPIRES_IN = "24h";
    });
});
