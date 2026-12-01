import { beforeAll, afterAll, describe, test, expect, jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "profile-test-only-secret-at-least-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";
const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const createdIds = [];
const invitationIds = [];
const { default: Invitation } = await import("../src/models/Invitation.js");
let cookie;
let userId;
let otherId;
let originalHash;

const patch = (data) => request(app).patch("/api/users/me")
    .set("Origin", process.env.CLIENT_URL).set("Cookie", cookie).send(data);

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, {
        dbName: "FeelTOK_profile_test", serverSelectionTimeoutMS: 5000
    });
    await Promise.all([User.init(), Invitation.init()]);
    for (let i = 0; i < 2; i++) {
        const invitation = await Invitation.create({code: randomUUID()});
        invitationIds.push(invitation._id);
        const res = await request(app).post("/api/auth/register").set("Origin", process.env.CLIENT_URL)
            .send({ email: `profile-${randomUUID()}@example.com`, password: "ProfileTest123!", displayName: "Profile Test", invitationCode: invitation.code });
        expect(res.status).toBe(201);
        createdIds.push(res.body.user._id);
        if (!i) {
            userId = res.body.user._id;
            cookie = res.headers["set-cookie"][0].split(";")[0];
        } else otherId = res.body.user._id;
    }
    originalHash = (await User.findById(userId).select("+passwordHash")).passwordHash;
    const searchFixtures = [
        ...Array.from({ length: 12 }, (_, i) => ({ name: `SearchTarget ${String(i).padStart(2, "0")}` })),
        { name: "SecretInactive SearchTarget", status: "suspended" },
        { name: "Legal Lookup Name" },
        { name: "Literal [name] .*" },
        { name: "Legal name", displayName: "Visible Alias" }
    ];
    for (const item of searchFixtures) {
        const user = await User.create({
            ...item, email: `search-${randomUUID()}@example.com`, passwordHash: originalHash,
            avatarUrl: item.name === "SearchTarget 00" ? "https://example.com/avatar.png" : null
        });
        createdIds.push(user.id);
    }
});

describe("Recipient search", () => {
    const search = (q) => request(app).get("/api/users/search").set("Cookie", cookie).query({ q });
    test.each(["searchtarget", "SEARCHtarget", "archTar"])("supports partial, case-insensitive name matching %s", async (q) => {
        const res = await search(q);
        expect(res.status).toBe(200);
        expect(res.body.users).toHaveLength(10);
        expect(res.body.users.every((user) => user.displayName.includes("SearchTarget"))).toBe(true);
    });
    test("limits results to ten, returning only ID, display name and avatar", async () => {
        const res = await search("SearchTarget");
        expect(res.body.users).toHaveLength(10);
        expect(res.body.users[0]).toMatchObject({ displayName: "SearchTarget 00", avatarUrl: "https://example.com/avatar.png" });
        for (const user of res.body.users) expect(Object.keys(user).sort()).toEqual(["_id", "avatarUrl", "displayName"]);
    });
    test("excludes the authenticated user and inactive accounts", async () => {
        const self = await User.findById(userId);
        expect((await search(self.displayName)).body.users.some((user) => user._id === userId)).toBe(false);
        expect((await search("SecretInactive")).body.users).toEqual([]);
    });
    test("supports a display name and legacy name fallback", async () => {
        expect((await search("Visible Alias")).body.users[0].displayName).toBe("Visible Alias");
        expect((await search("Legal Lookup")).body.users[0].displayName).toBe("Legal Lookup Name");
    });
    test.each(["[na", ".*"])("treats regex syntax as literal name text %s", async (q) => {
        const res = await search(q);
        expect(res.status).toBe(200);
        expect(res.body.users.map((user) => user.displayName)).toEqual(["Literal [name] .*"]);
    });
    test.each(["", "a", "  a  ", " "])("returns no matches below two characters %j", async (q) => {
        expect((await search(q)).body.users).toEqual([]);
    });
    test("validates query shape and requires authentication", async () => {
        expect((await search("x".repeat(101))).status).toBe(400);
        expect((await search(["aa", "bb"])).status).toBe(400);
        expect((await request(app).get("/api/users/search").set("Cookie", cookie)).status).toBe(400);
        expect((await request(app).get("/api/users/search?q=SearchTarget")).status).toBe(401);
    });
    test("returns an empty list when no users match", async () => {
        expect((await search("NobodyWithThisName")).body.users).toEqual([]);
    });
});

afterAll(async () => {
    jest.restoreAllMocks();
    if (mongoose.connection.readyState === 1) {
        await User.deleteMany({ _id: { $in: createdIds } });
        await Invitation.deleteMany({ _id: { $in: invitationIds } });
    }
    await mongoose.disconnect();
});

describe("Profile editing", () => {
    test("updates only the authenticated profile and synchronizes name fields", async () => {
        const res = await patch({ displayName: "  Updated Name  ", bio: "  My bio  ", personalStory: "My story\nSecond line" });
        expect(res.status).toBe(200);
        expect(res.body.user).toMatchObject({
            _id: userId, name: "Updated Name", displayName: "Updated Name",
            bio: "My bio", personalStory: "My story\nSecond line", role: "user", status: "active"
        });
        expect(res.body.user.passwordHash).toBeUndefined();
        expect(res.body.user.password).toBeUndefined();
        expect(res.body.token).toBeUndefined();
        const stored = await User.findById(userId).select("+passwordHash");
        expect(stored.bio).toBe("My bio");
        expect(stored.passwordHash).toBe(originalHash);
        expect((await User.findById(otherId)).displayName).toBe("Profile Test");
    });

    test("current-user endpoint restores saved fields after refresh", async () => {
        const res = await request(app).get("/api/auth/me").set("Cookie", cookie);
        expect(res.status).toBe(200);
        expect(res.body.user.displayName).toBe("Updated Name");
        expect(res.body.user.personalStory).toBe("My story\nSecond line");
    });

    test("allows clearing optional fields, preserving omitted fields", async () => {
        expect((await patch({ bio: "", personalStory: null })).status).toBe(200);
        const stored = await User.findById(userId);
        expect(stored.bio).toBeNull();
        expect(stored.personalStory).toBeNull();
        expect(stored.displayName).toBe("Updated Name");
    });

    test.each([
        {}, [], { displayName: " " }, { displayName: "x" }, { displayName: null },
        { displayName: "x".repeat(101) }, { bio: "x".repeat(501) },
        { personalStory: "x".repeat(5001) }, { bio: {} }, { personalStory: [] }
    ])("rejects invalid profile payload %j", async (payload) => {
        const before = await User.findById(userId).lean();
        expect((await patch(payload)).status).toBe(400);
        const after = await User.findById(userId).lean();
        expect(after).toEqual(before);
    });

    test.each([
        { role: "admin" }, { status: "suspended" }, { email: "attacker@example.com" },
        { passwordHash: "attacker" }, { password: "attacker" }, { name: "Override" },
        { _id: "000000000000000000000001" }, { avatarUrl: "javascript:alert(1)" },
        { $set: { role: "admin" } }
    ])("rejects protected/unsupported fields %j without partial updates", async (payload) => {
        const res = await patch({ displayName: "Must Not Save", ...payload });
        expect(res.status).toBe(400);
        const stored = await User.findById(userId).select("+passwordHash");
        expect(stored.displayName).toBe("Updated Name");
        expect(stored.role).toBe("user");
        expect(stored.status).toBe("active");
        expect(stored.passwordHash).toBe(originalHash);
    });

    test("cannot edit another user's URL", async () => {
        const res = await request(app).patch(`/api/users/${otherId}`)
            .set("Origin", process.env.CLIENT_URL).set("Cookie", cookie)
            .send({ displayName: "Attacker" });
        expect(res.status).toBe(404);
        expect((await User.findById(otherId)).displayName).toBe("Profile Test");
    });

    test("requires authentication, an active account, and trusted origin", async () => {
        expect((await request(app).patch("/api/users/me").set("Origin", process.env.CLIENT_URL)
            .send({ bio: "No cookie" })).status).toBe(401);
        expect((await request(app).patch("/api/users/me").set("Origin", "https://evil.example")
            .set("Cookie", cookie).send({ bio: "Untrusted" })).status).toBe(403);
        await User.updateOne({ _id: userId }, { $set: { status: "suspended" } });
        expect((await patch({ bio: "Inactive" })).status).toBe(401);
        await User.updateOne({ _id: userId }, { $set: { status: "active" } });
    });

    test("accepts boundary lengths", async () => {
        const res = await patch({ displayName: "x".repeat(100), bio: "x".repeat(500), personalStory: "x".repeat(5000) });
        expect(res.status).toBe(200);
        expect(res.body.user.personalStory).toHaveLength(5000);
    });

    test("returns safe errors when persistence fails", async () => {
        const spy = jest.spyOn(User, "findOneAndUpdate").mockRejectedValueOnce(new Error("Private database information"));
        const res = await patch({ bio: "Failing write" });
        expect(res.status).toBe(500);
        expect(res.text).not.toContain("Private database information");
        spy.mockRestore();
    });
});
