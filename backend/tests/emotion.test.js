import { beforeAll, beforeEach, afterAll, describe, test, expect, jest } from "@jest/globals";
import request from "supertest";
import mongoose from "mongoose";
import { randomUUID } from "node:crypto";
import { execFileSync } from "node:child_process";
import "dotenv/config";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "emotion-test-only-secret-at-least-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";
const { default: app } = await import("../src/app.js");
const { default: User } = await import("../src/models/User.js");
const { default: Invitation } = await import("../src/models/Invitation.js");
const { default: Emotion } = await import("../src/models/Emotion.js");
const { default: Notification } = await import("../src/models/Notification.js");
const types = ["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"];
const users = [];
const invitations = [];
const cookies = [];
const post = (data) => request(app).post("/api/emotions").set("Origin", process.env.CLIENT_URL).set("Cookie", cookies[0]).send({recipientId:users[1], ...data});
const get = (url) => request(app).get(url).set("Cookie", cookies[0]);
const record = (overrides = {}) => ({userId:users[0], emotionType:"love", message:"Existing activity", activityDate:new Date(), ...overrides});

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, {
        dbName:"FeelTOK_emotion_test", serverSelectionTimeoutMS:5000
    });
    await Promise.all([User.init(), Invitation.init(), Emotion.init(), Notification.init()]);
    for (let i = 0; i < 2; i++) {
        const invitation = await Invitation.create({code:randomUUID()});
        invitations.push(invitation._id);
        const res = await request(app).post("/api/auth/register").set("Origin", process.env.CLIENT_URL).send({
            displayName:"Emotion Test", email:`emotion-${randomUUID()}@example.com`, password:"EmotionTest123!", invitationCode:invitation.code
        });
        expect(res.status).toBe(201);
        users.push(res.body.user._id);
        cookies.push(res.headers["set-cookie"][0].split(";")[0]);
    }
});
beforeEach(async () => {
    await Emotion.deleteMany({userId:{$in:users}});
    await Notification.deleteMany({userId:{$in:users}});
});
afterAll(async () => {
    if (mongoose.connection.readyState === 1) {
        await Emotion.deleteMany({userId:{$in:users}});
        await Notification.deleteMany({userId:{$in:users}});
        await User.deleteMany({_id:{$in:users}});
        await Invitation.deleteMany({_id:{$in:invitations}});
    }
    await mongoose.disconnect();
});

describe("Emotion activities", () => {
    test("keeps the existing six database enum values", () => {
        expect(Emotion.schema.path("emotionType").enumValues).toEqual(types);
    });
    test.each(types)("records %s using JWT identity and server time", async (type) => {
        const before = Date.now();
        const res = await post({emotionType:type,message:"  A personal message  "});
        expect(res.status).toBe(201);
        expect(res.body.emotion).toMatchObject({userId:users[0],emotionType:type,message:"A personal message",recipientName:"Emotion Test",recipientId:users[1]});
        expect(new Date(res.body.emotion.activityDate).getTime()).toBeGreaterThanOrEqual(before);
        expect(new Date(res.body.emotion.activityDate).getTime()).toBeLessThanOrEqual(Date.now());
        const stored = await Emotion.findById(res.body.emotion._id);
        expect(stored.message).toBe("A personal message");
        const history = await get("/api/emotions");
        expect(history.body.emotions[0]._id).toBe(res.body.emotion._id);
    });
    test.each([undefined,null,"", "   "])("requires a registered recipient %j", async (recipientId) => {
        const res = await post({emotionType:"love",message:"For myself",recipientId});
        expect(res.status).toBe(400);
        expect(await Emotion.countDocuments({userId:users[0]})).toBe(0);
    });
    test("normalizes the existing UI thank-you alias", async () => {
        const res = await post({emotionType:"thank-you",message:"Thanks"});
        expect(res.status).toBe(201);
        expect(res.body.emotion.emotionType).toBe("thank_you");
    });
    test.each([
        {}, {emotionType:"unknown",message:"Text"}, {emotionType:[],message:"Text"},
        {emotionType:"love",message:" "}, {emotionType:"love",message:{}},
        {emotionType:"love",message:"x".repeat(1001)},
        {emotionType:"love",message:"Text",recipientName:[]},
        {emotionType:"love",message:"Text",recipientName:"x".repeat(101)},
        {emotionType:"love",message:"Text",userId:"000000000000000000000001"},
        {emotionType:"love",message:"Text",recipientId:"000000000000000000000001"},
        {emotionType:"love",message:"Text",activityDate:"2000-01-01T00:00:00.000Z"}
    ])("rejects invalid/readonly inputs %j without creating records", async (data) => {
        expect((await post(data)).status).toBe(400);
        expect(await Emotion.countDocuments({userId:users[0]})).toBe(0);
    });
    test("returns all existing records, sorted by activityDate rather than createdAt", async () => {
        const rows = Array.from({length:55}, (_,i)=>record({message:`Historical ${i}`,activityDate:new Date(2026,0,1,i)}));
        await Emotion.insertMany(rows);
        const latest = await Emotion.create(record({activityDate:new Date(2026,11,1),createdAt:new Date(2020,0,1)}));
        const res = await get("/api/emotions");
        expect(res.status).toBe(200);
        expect(res.body.emotions).toHaveLength(56);
        expect(res.body.emotions[0]._id).toBe(latest.id);
        const dates = res.body.emotions.map(e=>Date.parse(e.activityDate));
        expect(dates).toEqual([...dates].sort((a,b)=>b-a));
        expect((await get("/api/emotions")).body.emotions).toEqual(res.body.emotions);
    });
    test("returns accurate total, distinct categories and all six counts", async () => {
        await Emotion.insertMany([...types.map(emotionType=>record({emotionType})),record(),record(),record({userId:users[1],emotionType:"gratitude"})]);
        const res = await get("/api/emotions/stats");
        expect(res.status).toBe(200);
        expect(res.body.totalCount).toBe(8);
        expect(res.body.activeCategoryCount).toBe(6);
        expect(res.body.stats).toEqual(types.map(type=>({_id:type,count:type==="love"?3:1})));
    });
    test("counts missing categories as zero and updates after recording", async () => {
        let res = await get("/api/emotions/stats");
        expect(res.body.totalCount).toBe(0);
        expect(res.body.activeCategoryCount).toBe(0);
        expect(res.body.stats).toHaveLength(6);
        expect(res.body.stats.every(s=>s.count===0)).toBe(true);
        await post({emotionType:"apology",message:"Sorry"});
        await post({emotionType:"apology",message:"Again"});
        res = await get("/api/emotions/stats");
        expect(res.body.totalCount).toBe(2);
        expect(res.body.activeCategoryCount).toBe(1);
        expect(res.body.stats.find(s=>s._id==="apology").count).toBe(2);
    });
    test("filters a local month by UTC bounds, inclusively at start and exclusively at end", async () => {
        const start="2026-10-31T18:30:00.000Z", end="2026-11-30T18:30:00.000Z";
        await Emotion.insertMany([
            record({activityDate:new Date(Date.parse(start)-1),message:"Before"}),
            record({activityDate:new Date(start),message:"First"}),
            record({activityDate:new Date("2026-11-28T10:00:00Z"),emotionType:"gratitude",message:"Middle"}),
            record({activityDate:new Date(Date.parse(end)-1),message:"Last"}),
            record({activityDate:new Date(end),message:"After"}),
            record({userId:users[1],activityDate:new Date(start),message:"Other user"})
        ]);
        const res = await get("/api/emotions").query({start,end,userId:users[1]});
        expect(res.status).toBe(200);
        expect(res.body.emotions.map(e=>e.message)).toEqual(["Last","Middle","First"]);
    });
    test.each([
        {start:"bad",end:"bad"}, {start:"2026-11-01T00:00:00Z"},
        {start:"2026-11-01T00:00:00Z",end:"2026-10-01T00:00:00Z"},
        {start:"2026-11-01T00:00:00Z",end:"2026-11-01T00:00:00Z"},
        {start:["2026-11-01T00:00:00Z","other"],end:"2026-12-01T00:00:00Z"}
    ])("validates date ranges %j", async (query) => {
        expect((await get("/api/emotions").query(query)).status).toBe(400);
    });
    test("isolates users and requires authentication for all emotion endpoints", async () => {
        await Emotion.create(record({userId:users[1],message:"Private"}));
        expect((await get("/api/emotions").query({userId:users[1]})).body.emotions).toEqual([]);
        expect((await get("/api/emotions/stats")).body.totalCount).toBe(0);
        expect((await request(app).get("/api/emotions").set("Cookie",cookies[1])).body.emotions).toHaveLength(1);
        expect((await request(app).get("/api/emotions")).status).toBe(401);
        expect((await request(app).get("/api/emotions/stats")).status).toBe(401);
        expect((await request(app).post("/api/emotions").set("Origin",process.env.CLIENT_URL).send({emotionType:"love",message:"Text"})).status).toBe(401);
    });
});

describe("Registered recipient sending and notifications", () => {
    test("saves a recipient-owned notification linked to the sender and emotion", async () => {
        const res = await post({emotionType:"gratitude",message:"Thank you for your help"});
        expect(res.status).toBe(201);
        expect(res.body.emotion.recipientId).toBe(users[1]);
        expect(res.body.emotion.recipientName).toBe("Emotion Test");
        const notification = await Notification.findOne({referenceId:res.body.emotion._id}).lean();
        expect(notification.userId.toString()).toBe(users[1]);
        expect(notification.actorId.toString()).toBe(users[0]);
        expect(notification).toMatchObject({
            type:"emotion_received",title:"Emotion Test sent you Gratitude",
            body:"Thank you for your help",referenceType:"emotion",isRead:false,readAt:null
        });
        expect(notification.createdAt).toBeInstanceOf(Date);
        expect((await get("/api/emotions/stats")).body.totalCount).toBe(1);
        expect((await request(app).get("/api/emotions").set("Cookie",cookies[1])).body.emotions).toEqual([]);
    });
    test("only recipients can retrieve their emotion notifications", async () => {
        await post({emotionType:"love",message:"A private emotion"});
        const recipient = await request(app).get("/api/notifications").set("Cookie",cookies[1]);
        expect(recipient.status).toBe(200);
        expect(recipient.body.notifications).toHaveLength(1);
        expect(recipient.body.notifications[0].body).toBe("A private emotion");
        expect((await get("/api/notifications").query({userId:users[1]})).body.notifications).toEqual([]);
        expect((await request(app).get("/api/notifications")).status).toBe(401);
    });
    test.each(["self","missing","invalid",{},[]])("rejects self, missing and malformed recipients %j", async (value) => {
        const recipientId = value === "self" ? users[0] : value === "missing" ? new mongoose.Types.ObjectId().toString() : value;
        expect((await post({emotionType:"love",message:"Text",recipientId})).status).toBe(400);
        expect(await Emotion.countDocuments({userId:users[0]})).toBe(0);
        expect(await Notification.countDocuments({userId:users[1]})).toBe(0);
    });
    test("revalidates an account deactivated after search", async () => {
        await User.updateOne({_id:users[1]},{$set:{status:"suspended"}});
        try {
            expect((await post({emotionType:"love",message:"Text"})).status).toBe(400);
            expect(await Notification.countDocuments({userId:users[1]})).toBe(0);
        } finally {
            await User.updateOne({_id:users[1]},{$set:{status:"active"}});
        }
    });
    test("uses the current stored recipient name and rejects name spoofing", async () => {
        await User.updateOne({_id:users[1]},{$set:{displayName:"Renamed Recipient"}});
        try {
            expect((await post({emotionType:"love",message:"Text",recipientName:"Forged Name"})).status).toBe(400);
            const res = await post({emotionType:"love",message:"Text"});
            expect(res.status).toBe(201);
            expect(res.body.emotion.recipientName).toBe("Renamed Recipient");
        } finally {
            await User.updateOne({_id:users[1]},{$set:{displayName:"Emotion Test"}});
        }
    });
    test("rolls back the new emotion when notification creation fails", async () => {
        const spy = jest.spyOn(Notification,"create").mockRejectedValueOnce(new Error("Private database failure"));
        try {
            const res = await post({emotionType:"love",message:"Text"});
            expect(res.status).toBe(500);
            expect(res.text).not.toContain("Private database failure");
            expect(await Emotion.countDocuments({userId:users[0]})).toBe(0);
            expect(await Notification.countDocuments({userId:users[1]})).toBe(0);
        } finally { spy.mockRestore(); }
    });
    test("preserves legacy records without a registered recipient", async () => {
        await Emotion.create(record({recipientId:null,recipientName:"Old label"}));
        const res = await get("/api/emotions");
        expect(res.body.emotions[0]).toMatchObject({recipientId:null,recipientName:"Old label"});
    });
});

describe("Local calendar dates", () => {
    const utilsUrl = new URL("../../frontend/src/utils/emotionUtils.js", import.meta.url).href;
    const evaluate = (timezone, code) => JSON.parse(execFileSync(process.execPath,["--input-type=module","-e",`import {localMonthRange, groupActivitiesByLocalDay} from ${JSON.stringify(utilsUrl)}; ${code}`],{env:{...process.env,TZ:timezone},encoding:"utf8"}));
    test("maps UTC timestamps to local dates and counts unique active days in India", () => {
        const result = evaluate("Asia/Kolkata", `
            const activities = [
                {emotionType:'love',activityDate:'2026-10-31T18:30:00Z',recipientName:'Recipient',message:'First'},
                {emotionType:'gratitude',activityDate:'2026-11-01T00:00:00Z',message:'Second'},
                {emotionType:'love',activityDate:'2026-11-01T00:01:00Z',message:'Third'},
                {emotionType:'apology',activityDate:'2026-11-02T00:00:00Z',message:'Next day'},
                {emotionType:'love',activityDate:'2026-11-30T18:30:00Z',message:'Next month'}
            ];
            const days=groupActivitiesByLocalDay(activities,2026,10);
            console.log(JSON.stringify({range:localMonthRange(2026,10),activeDays:Object.keys(days).length,first:days[1]}));
        `);
        expect(result.range).toEqual({start:"2026-10-31T18:30:00.000Z",end:"2026-11-30T18:30:00.000Z"});
        expect(result.activeDays).toBe(2);
        expect(result.first).toHaveLength(3);
        expect(result.first[0]).toMatchObject({emotionType:"love",recipientName:"Recipient",message:"First"});
    });
    test("handles negative offsets and a daylight-saving transition", () => {
        const result = evaluate("America/Los_Angeles", `
            const days=groupActivitiesByLocalDay([
                {activityDate:'2026-11-01T06:59:00Z'},
                {activityDate:'2026-11-01T08:30:00Z'},
                {activityDate:'2026-11-01T09:30:00Z'}
            ],2026,10);
            console.log(JSON.stringify({range:localMonthRange(2026,10),activeDays:Object.keys(days).length,firstCount:days[1].length}));
        `);
        expect(result.range).toEqual({start:"2026-11-01T07:00:00.000Z",end:"2026-12-01T08:00:00.000Z"});
        expect(result.activeDays).toBe(1);
        expect(result.firstCount).toBe(2);
    });
});
