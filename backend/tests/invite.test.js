import { beforeAll, afterAll, describe, test, expect, jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "invitation-test-only-secret-at-least-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";
const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const { default: Invitation } = await import("../src/models/Invitation.js");
const users = [];
const seedInvitationIds = [];
let cookie;
let userId;
let otherId;
let generated;
let expired;
let redeemed;
let boundary;
const duration = 30 * 60 * 1000;
const post = (path, data = {}) => request(app).post(path)
    .set("Origin", process.env.CLIENT_URL).send(data);
const fixture = (values) => Invitation.create({ code: randomUUID(), issuedBy: userId, ...values });

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, {
        dbName: "FeelTOK_invitation_test", serverSelectionTimeoutMS: 5000
    });
    await Promise.all([User.init(), Invitation.init()]);
    for (let i = 0; i < 2; i++) {
        const invitation = await Invitation.create({code: randomUUID()});
        seedInvitationIds.push(invitation._id);
        const res = await post("/api/auth/register", {
            email: `invite-${randomUUID()}@example.com`, password: "InvitationTest123!", displayName: "Invitation Test", invitationCode: invitation.code
        });
        expect(res.status).toBe(201);
        users.push(res.body.user._id);
        if (!i) {
            userId = res.body.user._id;
            cookie = res.headers["set-cookie"][0].split(";")[0];
        } else otherId = res.body.user._id;
    }
    expired = await fixture({ expiresAt: new Date(Date.now() - 1000) });
    redeemed = await fixture({ isUsed: true, usedAt: new Date(), expiresAt: new Date(Date.now() - 1000) });
    boundary = await fixture({ expiresAt: new Date(Date.now() + 60_000) });
    await fixture({ issuedBy: otherId });
});

afterAll(async () => {
    jest.restoreAllMocks();
    if (mongoose.connection.readyState === 1) {
        await Invitation.deleteMany({ $or: [{ issuedBy: { $in: users } }, { _id: { $in: seedInvitationIds } }] });
        await User.deleteMany({ _id: { $in: users } });
    }
    await mongoose.disconnect();
});

describe("Invitation expiry", () => {
    const registration = (invitationCode) => ({
        email: `new-${randomUUID()}@example.com`, displayName: "Invited User",
        password: "InvitedTest123!", ...(invitationCode !== undefined ? { invitationCode } : {})
    });

    test.each([undefined, "FEEL-NOT-ISSUED", "FEEL2026", "FEEL-FAKE"])(
        "blocks direct registration with a missing or invented invitation %s", async (code) => {
            const data = registration(code);
            const res = await post("/api/auth/register", data);
            expect(res.status).toBe(403);
            expect(await User.findOne({ email: data.email })).toBeNull();
            expect(res.headers["set-cookie"]).toBeUndefined();
        }
    );

    test.each([{}, [], 123, "   "])("rejects malformed invitation codes %j", async (code) => {
        expect((await post("/api/auth/register", registration(code))).status).toBe(400);
    });

    test("uses a 30-minute model default", () => {
        const before = Date.now();
        const invitation = new Invitation({ code: randomUUID() });
        expect(invitation.expiresAt.getTime()).toBeGreaterThanOrEqual(before + duration);
        expect(invitation.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + duration);
    });

    test("generates an authenticated invitation valid for 30 minutes", async () => {
        const before = Date.now();
        const res = await post("/api/invitations/generate").set("Cookie", cookie);
        expect(res.status).toBe(201);
        generated = res.body.invitation;
        expect(generated.issuedBy).toBe(userId);
        expect(generated.isUsed).toBe(false);
        expect(new Date(generated.expiresAt).getTime()).toBeGreaterThanOrEqual(before + duration);
        expect(new Date(generated.expiresAt).getTime()).toBeLessThanOrEqual(Date.now() + duration);
        expect((await Invitation.findById(generated._id)).expiresAt.toISOString()).toBe(generated.expiresAt);
    });

    test("accepts an unexpired unused code", async () => {
        expect((await post("/api/invitations/verify", { code: generated.code })).status).toBe(200);
    });

    test("rejects an expired unused code", async () => {
        const res = await post("/api/invitations/verify", { code: expired.code });
        expect(res.status).toBe(410);
        expect(res.body.error.code).toBe("INVITATION_EXPIRED");
    });

    test("considers a code expired at the exact expiration timestamp", async () => {
        const spy = jest.spyOn(Date, "now").mockReturnValue(boundary.expiresAt.getTime());
        try {
            expect((await post("/api/invitations/verify", { code: boundary.code })).status).toBe(410);
        } finally { spy.mockRestore(); }
    });

    test("keeps redeemed codes classified as redeemed after their expiration", async () => {
        const res = await post("/api/invitations/verify", { code: redeemed.code });
        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe("INVITATION_ALREADY_USED");
    });

    test("keeps expired invitations in the creator's history, without exposing other users' codes", async () => {
        const res = await request(app).get("/api/invitations/my").set("Cookie", cookie);
        expect(res.status).toBe(200);
        expect(res.body.invitations.some((row) => row._id === expired.id && !row.isUsed)).toBe(true);
        expect(res.body.invitations.every((row) => row.issuedBy === userId)).toBe(true);
        expect(await Invitation.findById(expired._id)).not.toBeNull();
    });

    test("protects generation and creator history", async () => {
        expect((await post("/api/invitations/generate")).status).toBe(401);
        expect((await request(app).get("/api/invitations/my")).status).toBe(401);
    });

    test("verification does not redeem the code; registration rechecks it and records redemption", async () => {
        const invitation = await fixture({});
        const verification = await post("/api/invitations/verify", { code: invitation.code });
        expect(verification.status).toBe(200);
        expect(verification.body.expiresAt).toBe(invitation.expiresAt.toISOString());
        expect((await Invitation.findById(invitation._id)).isUsed).toBe(false);
        const res = await post("/api/auth/register", registration(invitation.code.toLowerCase()));
        expect(res.status).toBe(201);
        users.push(res.body.user._id);
        const used = await Invitation.findById(invitation._id);
        expect(used.isUsed).toBe(true);
        expect(used.usedBy.toString()).toBe(res.body.user._id);
        expect(used.usedAt).toBeInstanceOf(Date);
        expect((await post("/api/auth/register", registration(invitation.code))).status).toBe(409);
        expect((await post("/api/invitations/verify", { code: invitation.code })).status).toBe(409);
    });

    test("blocks registration when a verified code expires before submission", async () => {
        const invitation = await fixture({});
        expect((await post("/api/invitations/verify", { code: invitation.code })).status).toBe(200);
        await Invitation.updateOne({ _id: invitation._id }, { $set: { expiresAt: new Date(Date.now() - 1) } });
        const data = registration(invitation.code);
        expect((await post("/api/auth/register", data)).status).toBe(410);
        expect(await User.findOne({ email: data.email })).toBeNull();
    });

    test("rejects a claim if the code expires while the password is being hashed", async () => {
        const invitation = await fixture({});
        const originalHash = User.hashPassword;
        const spy = jest.spyOn(User, "hashPassword").mockImplementationOnce(async (password) => {
            await Invitation.updateOne({ _id: invitation._id }, { $set: { expiresAt: new Date(Date.now() - 1) } });
            return originalHash(password);
        });
        try {
            const data = registration(invitation.code);
            expect((await post("/api/auth/register", data)).status).toBe(409);
            expect(await User.findOne({ email: data.email })).toBeNull();
        } finally { spy.mockRestore(); }
    });

    test("allows only one account when registrations race for the same code", async () => {
        const invitation = await fixture({});
        const first = registration(invitation.code);
        const second = registration(invitation.code);
        const responses = await Promise.all([
            post("/api/auth/register", first), post("/api/auth/register", second)
        ]);
        for (const res of responses) if (res.status === 201) users.push(res.body.user._id);
        expect(responses.map((res) => res.status).sort()).toEqual([201, 409]);
        expect(await User.countDocuments({ email: { $in: [first.email, second.email] } })).toBe(1);
        expect((await Invitation.findById(invitation._id)).isUsed).toBe(true);
    });

    test("releases the claim if account creation fails", async () => {
        const invitation = await fixture({});
        const spy = jest.spyOn(User, "create").mockRejectedValueOnce(new Error("Test persistence failure"));
        try {
            const data = registration(invitation.code);
            expect((await post("/api/auth/register", data)).status).toBe(500);
            expect(await User.findOne({ email: data.email })).toBeNull();
            const stored = await Invitation.findById(invitation._id);
            expect(stored.isUsed).toBe(false);
            expect(stored.usedBy).toBeNull();
            expect(stored.usedAt).toBeNull();
        } finally { spy.mockRestore(); }
        const retry = await post("/api/auth/register", registration(invitation.code));
        expect(retry.status).toBe(201);
        users.push(retry.body.user._id);
    });
});
