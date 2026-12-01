import { beforeAll, beforeEach, afterAll, test, expect, jest } from "@jest/globals";
import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { io as connect } from "socket.io-client";
import { notificationRows, relativeTime } from "../../frontend/src/utils/notificationUtils.js";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "notification-test-secret-with-at-least-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";
const { default: app } = await import("../src/app.js");
const { attachGroupRealtime } = await import("../src/socket.js");
const { default: User } = await import("../src/models/User.js");
const { default: Group } = await import("../src/models/Group.js");
const { default: GroupMember } = await import("../src/models/GroupMember.js");
const { default: Message } = await import("../src/models/Message.js");
const { default: Emotion } = await import("../src/models/Emotion.js");
const { default: Notification } = await import("../src/models/Notification.js");
const users = [], cookies = [], sockets = [];
let server, realtime, url;
const api = (method, path, data, index = 1) => request(app)[method](path).set("Origin", process.env.CLIENT_URL).set("Cookie", cookies[index]).send(data);
const createGroup = async () => {
    const res = await api("post", "/api/groups", { name: "Positive Vibes", memberIds: [users[1].id] }, 0);
    expect(res.status).toBe(201); return res.body.group;
};
const sendEmotion = async (emotionType = "love") => {
    const res = await api("post", "/api/emotions", { emotionType, recipientId: users[1].id, message: "A personal message" }, 0);
    expect(res.status).toBe(201); return res.body.emotion;
};
const sendText = (groupId, data = {}) => api("post", `/api/groups/${groupId}/messages`, { messageType: "text", content: "Hello", clientMessageId: randomUUID(), ...data }, 0);
const feed = async (filter = "all", index = 1) => (await api("get", `/api/notifications?filter=${filter}`, undefined, index)).body;
const socketClient = index => new Promise((resolve, reject) => {
    const socket = connect(url, { transports: ["websocket"], forceNew: true, reconnection: false, extraHeaders: { Origin: process.env.CLIENT_URL, Cookie: cookies[index] }, auth: { userId: users[2].id } });
    sockets.push(socket); socket.once("connect", () => resolve(socket)); socket.once("connect_error", reject);
});
const nextEvent = (socket, name) => new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Missing ${name}`)), 3000);
    socket.once(name, payload => { clearTimeout(timer); resolve(payload); });
});
async function cleanup() {
    for (const socket of sockets.splice(0)) socket.disconnect();
    const userIds = users.map(user => user._id);
    const groupIds = await Group.find({ createdBy: { $in: userIds } }).distinct("_id");
    await Notification.deleteMany({ userId: { $in: userIds } });
    await Emotion.deleteMany({ userId: { $in: userIds } });
    await Message.deleteMany({ groupId: { $in: groupIds } });
    await GroupMember.deleteMany({ groupId: { $in: groupIds } });
    await Group.deleteMany({ _id: { $in: groupIds } });
}
beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, { dbName: "FeelTOK_notification_test", serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Group.init(), GroupMember.init(), Message.init(), Emotion.init(), Notification.init()]);
    for (let i = 0; i < 3; i++) {
        const user = await User.create({ name: `Notification Person ${i}`, displayName: `Notification Person ${i}`, email: `notification-${randomUUID()}@example.com`, passwordHash: "test-only-unused-hash" });
        users.push(user); cookies.push(`feeltok.auth=${jwt.sign({}, process.env.JWT_SECRET, { subject: user.id, algorithm: "HS256", issuer: "feeltok", audience: "feeltok-web", expiresIn: "24h" })}`);
    }
    server = createServer(app); realtime = attachGroupRealtime(server, app);
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve)); url = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(cleanup);
afterAll(async () => {
    await cleanup(); await new Promise(resolve => realtime.close(resolve));
    await User.deleteMany({ _id: { $in: users.map(user => user._id) } }); await mongoose.disconnect();
});

test.each(["love", "gratitude", "apology", "appreciation", "mindfulness", "thank_you"])("generates one unread received %s notification with safe details", async type => {
    const emotion = await sendEmotion(type);
    const data = await feed(); expect(data.unreadCount).toBe(1); expect(data.notifications).toHaveLength(1);
    expect(data.notifications[0]).toMatchObject({ type: "emotion_received", referenceId: emotion._id, isRead: false, available: true, emotion: { emotionType: type, message: "A personal message" }, sender: { displayName: users[0].displayName } });
    expect(JSON.stringify(data)).not.toContain("passwordHash"); expect(JSON.stringify(data)).not.toContain("@example.com");
    expect((await feed("all", 0)).notifications).toEqual([]);
});
test("generates membership notifications only for added members", async () => {
    const group = await createGroup(); const data = await feed();
    expect(data.notifications).toHaveLength(1); expect(data.notifications[0]).toMatchObject({ type: "group_invite", title: "You have been added to Positive Vibes.", referenceId: group._id, available: true, group: { _id: group._id, name: "Positive Vibes" } });
    expect((await feed("all", 0)).notifications).toEqual([]); expect((await feed("all", 2)).notifications).toEqual([]);
});
test("group messages and emotions create notifications without sender notifications or retry duplicates", async () => {
    const group = await createGroup(); const clientMessageId = randomUUID();
    await sendText(group._id, { clientMessageId }); await sendText(group._id, { clientMessageId });
    await sendText(group._id, { messageType: "emotion", content: undefined, emotionType: "thank_you" });
    const data = await feed(); expect(data.notifications.filter(row => row.type === "group_message")).toHaveLength(2);
    for (const row of data.notifications) expect(row.group._id).toBe(group._id);
    expect((await feed("all", 0)).unreadCount).toBe(0);
});
test("filters all/unread/Hi Six, counts raw unread records and orders newest first", async () => {
    const group = await createGroup(); await sendText(group._id); await sendEmotion();
    let data = await feed(); expect(data.notifications).toHaveLength(3); expect(data.unreadCount).toBe(3);
    const dates = data.notifications.map(row => Date.parse(row.createdAt)); expect(dates).toEqual([...dates].sort((a,b) => b-a));
    expect((await feed("hi-six")).notifications.map(row => row.type)).toEqual(["emotion_received"]);
    await api("patch", `/api/notifications/${data.notifications[0]._id}/read`);
    data = await feed("unread"); expect(data.notifications).toHaveLength(2); expect(data.unreadCount).toBe(2);
    expect((await api("get", "/api/notifications/unread-count")).body.unreadCount).toBe(2);
    expect((await api("get", "/api/notifications?filter=invalid")).status).toBe(400);
});
test("all activity includes existing notification categories without generating extra features", async () => {
    await Notification.create({ userId: users[1]._id, type: "system", title: "Existing record", body: "Existing record" });
    expect((await feed()).notifications[0].type).toBe("system"); expect((await feed("hi-six")).notifications).toEqual([]);
});
test("individual read is idempotent, stores timestamps and persists on subsequent fetch", async () => {
    await sendEmotion(); const row = (await feed()).notifications[0];
    expect((await api("patch", `/api/notifications/${row._id}/read`)).status).toBe(200);
    const saved = await Notification.findById(row._id); expect(saved.isRead).toBe(true); expect(saved.readAt).toBeInstanceOf(Date); expect(saved.updatedAt).toBeInstanceOf(Date);
    await api("patch", `/api/notifications/${row._id}/read`);
    expect((await Notification.findById(row._id)).readAt).toEqual(saved.readAt);
    expect((await feed()).notifications[0].isRead).toBe(true); expect((await feed("unread")).notifications).toEqual([]);
});
test("marks all owned records, leaves other recipients untouched, and supports an empty feed", async () => {
    await sendEmotion(); const other = await Notification.create({ userId: users[2]._id, type: "system", title: "Other", body: "Other" });
    const result = await api("patch", "/api/notifications/read-all"); expect(result.body.ids).toHaveLength(1); expect(result.body.unreadCount).toBe(0);
    expect((await Notification.findById(other._id)).isRead).toBe(false);
    expect((await api("patch", "/api/notifications/read-all")).body.ids).toEqual([]);
});
test("batch read marks exactly the selected grouped notification IDs", async () => {
    const group = await createGroup(); await sendText(group._id); await sendText(group._id);
    const rows = (await feed()).notifications, ids = rows.filter(row => row.type === "group_message").map(row => row._id);
    expect((await api("patch", "/api/notifications/read", { ids })).body.unreadCount).toBe(1);
    expect((await feed("unread")).notifications[0].type).toBe("group_invite");
});
test("prevents access and modification across recipients, including mixed-owner batches", async () => {
    await sendEmotion(); const row = (await feed()).notifications[0];
    expect((await api("get", `/api/notifications?userId=${users[1].id}`, undefined, 2)).body.notifications).toEqual([]);
    expect((await api("patch", `/api/notifications/${row._id}/read`, undefined, 2)).status).toBe(404);
    const owned = await Notification.create({ userId: users[2]._id, type: "system", title: "Owned", body: "Owned" });
    expect((await api("patch", "/api/notifications/read", { ids: [owned.id, row._id] }, 2)).status).toBe(404);
    expect((await Notification.findById(owned._id)).isRead).toBe(false); expect((await Notification.findById(row._id)).isRead).toBe(false);
});
test.each([{}, { ids: [] }, { ids: ["invalid"] }, { ids: {} }])("validates read IDs %j", async data => { expect((await api("patch", "/api/notifications/read", data)).status).toBe(400); });
test("rejects unauthenticated, cross-origin read writes and public arbitrary creation", async () => {
    for (const path of ["/api/notifications", "/api/notifications/unread-count"]) expect((await request(app).get(path)).status).toBe(401);
    expect((await request(app).patch("/api/notifications/read-all").set("Origin", process.env.CLIENT_URL)).status).toBe(401);
    expect((await request(app).patch("/api/notifications/read-all").set("Cookie", cookies[1]).set("Origin", "https://evil.example")).status).toBe(403);
    expect((await api("post", "/api/notifications", { userId: users[2].id, body: "Forged" })).status).toBe(404);
});
test("invalid references do not leak another user's emotion or enable group access", async () => {
    const emotion = await sendEmotion(); const group = await createGroup();
    await Notification.create({ userId: users[2]._id, actorId: users[0]._id, type: "emotion_received", title: "Forged reference", body: "Stored body", referenceType: "emotion", referenceId: emotion._id });
    const outsider = await feed("all", 2); expect(outsider.notifications[0].available).toBe(false); expect(outsider.notifications[0].emotion).toBeUndefined(); expect(outsider.notifications[0].body).not.toBe("Stored body");
    await GroupMember.deleteOne({ groupId: group._id, userId: users[1]._id });
    const unavailable = (await feed()).notifications.find(row => row.type === "group_invite"); expect(unavailable.available).toBe(false); expect(unavailable.group).toBeUndefined();
    expect((await api("get", `/api/groups/${group._id}/messages`)).status).toBe(403);
});
test("grouped UI rows use actual unread counts and retain separate read history", () => {
    const rows = [
        { _id: "3", type: "group_message", group: { _id: "g" }, available: true, isRead: false, createdAt: "2026-11-28T12:00:00Z" },
        { _id: "2", type: "group_message", group: { _id: "g" }, available: true, isRead: false, createdAt: "2026-11-28T11:00:00Z" },
        { _id: "1", type: "group_message", group: { _id: "g" }, available: true, isRead: true, createdAt: "2026-11-28T10:00:00Z" }
    ];
    expect(notificationRows(rows, "all").map(row => row.ids)).toEqual([["3", "2"], ["1"]]);
    expect(notificationRows(rows, "unread")).toHaveLength(1); expect(notificationRows(rows, "hi-six")).toEqual([]);
});
test("relative timestamps cover minutes, hours and local yesterday", () => {
    const now = new Date(2026, 10, 28, 15);
    expect(relativeTime(now, now)).toBe("Just now"); expect(relativeTime(new Date(+now-12*60000), now)).toBe("12 minutes ago");
    expect(relativeTime(new Date(+now-60*60000), now)).toBe("1 hour ago"); expect(relativeTime(new Date(2026,10,27,15), now)).toBe("Yesterday");
});
test("delivers saved notifications to the intended user room only and syncs read state across sockets", async () => {
    const recipient = await socketClient(1), secondTab = await socketClient(1), outsider = await socketClient(2), sender = await socketClient(0);
    let leaks = 0; outsider.on("notification:new", () => leaks++); sender.on("notification:new", () => leaks++);
    outsider.emit("notification:join", { userId: users[1].id });
    const delivered = nextEvent(recipient, "notification:new"), otherTab = nextEvent(secondTab, "notification:new");
    await sendEmotion(); const row = await delivered; expect((await otherTab)._id).toBe(row._id);
    expect(await Notification.exists({ _id: row._id, userId: users[1]._id })).toBeTruthy(); expect(row.emotion.emotionType).toBe("love");
    const readEvent = nextEvent(secondTab, "notification:read"); await api("patch", `/api/notifications/${row._id}/read`);
    expect((await readEvent).ids).toEqual([row._id]); expect(leaks).toBe(0);
});
test("membership and socket group-message activities also deliver notification events", async () => {
    const recipient = await socketClient(1), sender = await socketClient(0);
    const added = nextEvent(recipient, "notification:new"); const group = await createGroup(); expect((await added).type).toBe("group_invite");
    const delivered = nextEvent(recipient, "notification:new");
    const message = { messageType: "text", content: "Socket notification", clientMessageId: randomUUID() };
    expect((await sender.timeout(3000).emitWithAck("group:send", { groupId: group._id, message })).success).toBe(true);
    const row = await delivered; expect(row.type).toBe("group_message"); expect(row.group._id).toBe(group._id);
    let duplicates = 0; recipient.on("notification:new", () => duplicates++);
    expect((await sender.timeout(3000).emitWithAck("group:send", { groupId: group._id, message })).duplicate).toBe(true); expect(duplicates).toBe(0);
});
test("notification storage failure rolls back new group and memberships", async () => {
    const spy = jest.spyOn(Notification, "insertMany").mockRejectedValueOnce(new Error("Failure"));
    try {
        expect((await api("post", "/api/groups", { name: "Rollback", memberIds: [users[1].id] }, 0)).status).toBe(500);
        expect(await Group.countDocuments({ createdBy: users[0]._id })).toBe(0); expect(await GroupMember.countDocuments({ userId: users[0]._id })).toBe(0);
    } finally { spy.mockRestore(); }
});
