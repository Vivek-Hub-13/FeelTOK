import request from "supertest";
import mongoose from "mongoose";
import app from "../src/app.js";
import User from "../src/models/User.js";

const MONGO_TEST_URI = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/FeelTOK";

describe("AUTH-01 & AUTH-02: Authentication & Session Suite", () => {
    beforeAll(async () => {
        if (mongoose.connection.readyState === 0) {
            await mongoose.connect(MONGO_TEST_URI);
        }
    });

    afterAll(async () => {
        await mongoose.connection.close();
    });

    const testEmail = `test_${Date.now()}@feeltok.com`;
    const testPassword = "Password123!";
    const testName = "Jane Doe";

    let authCookie = null;

    test("POST /api/auth/register should create a new user and never return passwordHash", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                email: testEmail,
                password: testPassword,
                displayName: testName
            });

        expect(res.status).toBe(201);
        expect(res.body.success).toBe(true);
        expect(res.body.user).toBeDefined();
        expect(res.body.user.email).toBe(testEmail.toLowerCase());
        expect(res.body.user.displayName).toBe(testName);
        expect(res.body.user.passwordHash).toBeUndefined();
    });

    test("POST /api/auth/register should reject duplicate email with 409", async () => {
        const res = await request(app)
            .post("/api/auth/register")
            .send({
                email: testEmail,
                password: "anotherpassword",
                displayName: "Duplicate User"
            });

        expect(res.status).toBe(409);
        expect(res.body.error.code).toBe("EMAIL_ALREADY_EXISTS");
    });

    test("POST /api/auth/login should reject invalid credentials with 401", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: testEmail,
                password: "wrongpassword"
            });

        expect(res.status).toBe(401);
        expect(res.body.error.code).toBe("INVALID_CREDENTIALS");
    });

    test("POST /api/auth/login should authenticate and return session cookie", async () => {
        const res = await request(app)
            .post("/api/auth/login")
            .send({
                email: testEmail,
                password: testPassword
            });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.email).toBe(testEmail.toLowerCase());
        expect(res.headers["set-cookie"]).toBeDefined();

        authCookie = res.headers["set-cookie"];
    });

    test("GET /api/auth/me should return authenticated user profile when session cookie is provided", async () => {
        const res = await request(app)
            .get("/api/auth/me")
            .set("Cookie", authCookie);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.user.email).toBe(testEmail.toLowerCase());
    });

    test("POST /api/auth/logout should destroy session and clear cookie", async () => {
        const res = await request(app)
            .post("/api/auth/logout")
            .set("Cookie", authCookie);

        expect(res.status).toBe(204);

        // Subsequent check to /me should now fail with 401
        const meRes = await request(app)
            .get("/api/auth/me")
            .set("Cookie", authCookie);

        expect(meRes.status).toBe(401);
    });
});
