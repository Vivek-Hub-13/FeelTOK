import { beforeAll, beforeEach, afterAll, test, expect, jest } from "@jest/globals";
import "dotenv/config";
import mongoose from "mongoose";
import jwt from "jsonwebtoken";
import request from "supertest";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { io as connect } from "socket.io-client";

process.env.NODE_ENV = "test";
process.env.CLIENT_URL = "http://localhost:5173";
process.env.JWT_SECRET = "group-test-secret-with-at-least-thirty-two-bytes";
process.env.JWT_EXPIRES_IN = "24h";
const { default: app } = await import("../src/app.js");
const { attachGroupRealtime } = await import("../src/socket.js");
const { default: User } = await import("../src/models/User.js");
const { default: Group } = await import("../src/models/Group.js");
const { default: GroupMember } = await import("../src/models/GroupMember.js");
const { default: Message, emotionTypes } = await import("../src/models/Message.js");
const { default: Notification } = await import("../src/models/Notification.js");
const users = [], cookies = [], sockets = [];
let server, realtime, url, groupId;
const cookie = (id, expiresIn = "24h") => `feeltok.auth=${jwt.sign({}, process.env.JWT_SECRET, { subject: id.toString(), algorithm: "HS256", issuer: "feeltok", audience: "feeltok-web", expiresIn })}`;
const api = (method, path, data, index = 0) => request(app)[method](path).set("Origin", process.env.CLIENT_URL).set("Cookie", cookies[index]).send(data);
const text = (content = "Hello circle") => ({ messageType: "text", content, clientMessageId: randomUUID() });
const send = data => api("post", `/api/groups/${groupId}/messages`, data);
const group = (data = {}) => api("post", "/api/groups", { name: "Test Circle", memberIds: [users[1].id], ...data });
const socketClient = (index = 0, options = {}) => new Promise((resolve, reject) => {
    const socket = connect(url, { transports: ["websocket"], forceNew: true, reconnection: false,
        extraHeaders: { Origin: process.env.CLIENT_URL, Cookie: cookies[index] }, ...options });
    sockets.push(socket);
    socket.once("connect", () => resolve(socket));
    socket.once("connect_error", reject);
});
const event = (socket, name) => new Promise((resolve, reject) => {
    const timeout = setTimeout(() => reject(new Error(`Missing ${name}`)), 3000);
    socket.once(name, data => { clearTimeout(timeout); resolve(data); });
});
const ack = (socket, name, data) => socket.timeout(3000).emitWithAck(name, data);

beforeAll(async () => {
    await mongoose.connect(process.env.MONGO_TEST_URI || process.env.MONGO_URI || process.env.MONGODB_URI, { dbName: "FeelTOK_group_test", serverSelectionTimeoutMS: 5000 });
    await Promise.all([User.init(), Group.init(), GroupMember.init(), Message.init(), Notification.init()]);
    for (let i = 0; i < 4; i++) {
        const user = await User.create({ name: `Group Person ${i}`, displayName: `Group Person ${i}`, email: `group-${randomUUID()}@example.com`, passwordHash: "test-only-unused-hash", status: i === 3 ? "suspended" : "active" });
        users.push(user); cookies.push(cookie(user._id));
    }
    server = createServer(app); realtime = attachGroupRealtime(server, app);
    await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
    url = `http://127.0.0.1:${server.address().port}`;
});
beforeEach(async () => {
    for (const socket of sockets.splice(0)) socket.disconnect();
    const ids = await Group.find({ createdBy: users[0]._id }).distinct("_id");
    await Notification.deleteMany({ actorId: { $in: users.map(user => user._id) }, type: { $in: ["group_message", "group_invite"] } });
    await Message.deleteMany({ groupId: { $in: ids } });
    await GroupMember.deleteMany({ groupId: { $in: ids } });
    await Group.deleteMany({ _id: { $in: ids } });
    const result = await group(); expect(result.status).toBe(201); groupId = result.body.group._id;
});
afterAll(async () => {
    for (const socket of sockets) socket.disconnect();
    await new Promise(resolve => realtime.close(resolve));
    const ids = await Group.find({ createdBy: users[0]._id }).distinct("_id");
    await Notification.deleteMany({ actorId: { $in: users.map(user => user._id) } });
    await Message.deleteMany({ groupId: { $in: ids } });
    await GroupMember.deleteMany({ groupId: { $in: ids } });
    await Group.deleteMany({ _id: { $in: ids } });
    await User.deleteMany({ _id: { $in: users.map(user => user._id) } });
    await mongoose.disconnect();
});

test("creates one owner and unique selected members in the existing collections", async () => {
    const res = await group({ memberIds: [users[0].id, users[1].id, users[1].id] });
    expect(res.status).toBe(201); expect(res.body.group.memberCount).toBe(2);
    const rows = await GroupMember.find({ groupId: res.body.group._id });
    expect(rows).toHaveLength(2); expect(rows.find(row => row.userId.equals(users[0]._id)).role).toBe("owner");
    await expect(GroupMember.create({ groupId, userId: users[1]._id })).rejects.toMatchObject({ code: 11000 });
});
test.each([
    { name: " " }, { name: "x".repeat(101) }, { description: {} }, { description: "x".repeat(1001) },
    { memberIds: [] }, { memberIds: ["invalid"] }, { memberIds: [new mongoose.Types.ObjectId().toString()] }, { createdBy: "spoofed" }
])("rejects invalid group input %j", async data => { expect((await group(data)).status).toBe(400); });
test("rejects self-only and inactive members", async () => {
    expect((await group({ memberIds: [users[0].id] })).status).toBe(400);
    expect((await group({ memberIds: [users[3].id] })).status).toBe(400);
});
test("reuses private-field-free user search for group selection", async () => {
    const res = await api("get", "/api/users/search?q=pErSoN");
    expect(res.status).toBe(200); expect(res.body.users.map(user => user._id)).toEqual(expect.arrayContaining([users[1].id, users[2].id]));
    expect(res.body.users).toHaveLength(2);
    for (const user of res.body.users) expect(Object.keys(user).sort()).toEqual(["_id", "avatarUrl", "displayName"]);
});
test("lists only memberships, ignores forged userId, and provides latest preview", async () => {
    const sent = await send(text()); expect(sent.status).toBe(201);
    for (const index of [0,1]) {
        const res = await api("get", `/api/groups?userId=${users[2].id}`, undefined, index);
        expect(res.body.groups).toHaveLength(1); expect(res.body.groups[0]).toMatchObject({ _id: groupId, memberCount: 2, latestMessage: { content: "Hello circle" } });
    }
    expect((await api("get", "/api/groups", undefined, 2)).body.groups).toEqual([]);
});
test("requires authentication and trusted origins", async () => {
    for (const path of ["/api/groups", `/api/groups/${groupId}/messages`]) expect((await request(app).get(path)).status).toBe(401);
    expect((await request(app).post("/api/groups").set("Origin", process.env.CLIENT_URL).send({})).status).toBe(401);
    expect((await request(app).post(`/api/groups/${groupId}/messages`).set("Cookie", cookies[0]).set("Origin", "https://evil.example").send(text())).status).toBe(403);
});
test("rejects outsider group history and sending, invalid groups and private recipients", async () => {
    expect((await api("get", `/api/groups/${groupId}/messages`, undefined, 2)).status).toBe(403);
    expect((await api("post", `/api/groups/${groupId}/messages`, text(), 2)).status).toBe(403);
    expect((await api("get", "/api/groups/invalid/messages")).status).toBe(400);
    expect((await api("get", `/api/groups/${new mongoose.Types.ObjectId()}/messages`)).status).toBe(403);
    expect((await send({ ...text(), recipientId: users[1].id })).status).toBe(400);
    expect((await send({ ...text(), senderId: users[1].id })).status).toBe(400);
    expect((await request(app).post("/api/messages").set("Cookie", cookies[0]).set("Origin", process.env.CLIENT_URL).send(text())).status).toBe(404);
});
test.each([{ content: " " }, { content: "x".repeat(2001) }, { content: {} }, { messageType: "direct" }, { clientMessageId: "bad" }, { messageType: "emotion", emotionType: "invalid", content: null }])("validates message %j", async data => { expect((await send({ ...text(), ...data })).status).toBe(400); });
test.each(emotionTypes)("persists and retrieves group Hi Six %s", async emotionType => {
    const res = await send({ messageType: "emotion", emotionType, clientMessageId: randomUUID() });
    expect(res.status).toBe(201); expect(res.body.message).toMatchObject({ groupId, senderId: users[0].id, messageType: "emotion", emotionType });
    const history = await api("get", `/api/groups/${groupId}/messages`, undefined, 1);
    expect(history.body.messages[0]._id).toBe(res.body.message._id); expect(history.body.messages[0].sender.displayName).toBe(users[0].displayName);
    expect(JSON.stringify(history.body)).not.toContain("@example.com");
});
test("history is chronological and survives subsequent requests", async () => {
    await send(text("First")); await api("post", `/api/groups/${groupId}/messages`, text("Second"), 1);
    const read = () => api("get", `/api/groups/${groupId}/messages`);
    const first = await read(); expect(first.body.messages.map(row => row.content)).toEqual(["First", "Second"]);
    expect((await read()).body).toEqual(first.body);
});
test("idempotent retries create one message and one recipient-only notification", async () => {
    const data = text(); const a = await send(data); const b = await send(data);
    expect(a.status).toBe(201); expect(b.status).toBe(200); expect(b.body.duplicate).toBe(true); expect(b.body.message._id).toBe(a.body.message._id);
    expect(await Message.countDocuments({ groupId })).toBe(1);
    const notifications = await Notification.find({ referenceId: a.body.message._id });
    expect(notifications).toHaveLength(1); expect(notifications[0]).toMatchObject({ type: "group_message", referenceType: "message", body: "Hello circle" });
    expect(notifications[0].userId.equals(users[1]._id)).toBe(true);
    const feed = (await api("get", "/api/notifications", undefined, 1)).body.notifications;
    expect(feed).toHaveLength(2);
    expect(feed.map(row => row.type).sort()).toEqual(["group_invite", "group_message"]);
    expect((await api("get", "/api/notifications")).body.notifications).toEqual([]);
    const another = await group({ name: "Other" });
    expect((await api("post", `/api/groups/${another.body.group._id}/messages`, data)).status).toBe(409);
});
test("compensates message writes when notification storage fails", async () => {
    const spy = jest.spyOn(Notification, "insertMany").mockRejectedValueOnce(new Error("Internal details"));
    try { const res = await send(text()); expect(res.status).toBe(500); expect(res.text).not.toContain("Internal details"); expect(await Message.countDocuments({ groupId })).toBe(0); }
    finally { spy.mockRestore(); }
});
test("concurrent retries save one message and reject reusing its ID for changed content", async () => {
    const data = text();
    const results = await Promise.all(Array.from({ length: 4 }, () => send(data)));
    expect(results.every(res => [200,201].includes(res.status))).toBe(true);
    expect(new Set(results.map(res => res.body.message._id)).size).toBe(1);
    expect(await Message.countDocuments({ groupId })).toBe(1);
    expect(await Notification.countDocuments({ referenceId: results[0].body.message._id })).toBe(1);
    expect((await send({ ...data, content: "Changed" })).status).toBe(409);
});
test("archived groups reject both retrieval and sending", async () => {
    await Group.updateOne({ _id: groupId }, { status: "archived" });
    expect((await api("get", `/api/groups/${groupId}/messages`)).status).toBe(403);
    expect((await send(text())).status).toBe(403);
    expect((await api("get", "/api/groups")).body.groups).toEqual([]);
});
test("compensates group writes when membership storage fails", async () => {
    const count = await Group.countDocuments({ createdBy: users[0]._id });
    const spy = jest.spyOn(GroupMember, "insertMany").mockRejectedValueOnce(new Error("Failure"));
    try { expect((await group()).status).toBe(500); expect(await Group.countDocuments({ createdBy: users[0]._id })).toBe(count); }
    finally { spy.mockRestore(); }
});
test("authenticates socket cookies and rejects invalid, expired, inactive or untrusted connections", async () => {
    await expect(socketClient(0, { extraHeaders: { Origin: process.env.CLIENT_URL } })).rejects.toThrow();
    for (const token of ["feeltok.auth=invalid", cookie(users[0]._id, -1), cookies[3]]) await expect(socketClient(0, { extraHeaders: { Origin: process.env.CLIENT_URL, Cookie: token } })).rejects.toThrow();
    await expect(socketClient(0, { extraHeaders: { Origin: "https://evil.example", Cookie: cookies[0] } })).rejects.toThrow();
});
test("delivers real-time text and all emotions to authorized group rooms without duplicates", async () => {
    const sender = await socketClient(0), recipient = await socketClient(1), outsider = await socketClient(2);
    expect((await ack(sender, "group:join", { groupId })).success).toBe(true);
    expect((await ack(recipient, "group:join", { groupId })).success).toBe(true);
    expect((await ack(outsider, "group:join", { groupId })).success).toBe(false);
    let outsiderEvents = 0, recipientEvents = 0;
    outsider.on("group:message", () => outsiderEvents++); recipient.on("group:message", () => recipientEvents++);
    const data = text("Real-time hello");
    const received = event(recipient, "group:message");
    const sent = await ack(sender, "group:send", { groupId, message: data });
    expect(sent.success).toBe(true); expect((await received)._id).toBe(sent.message._id);
    expect((await ack(sender, "group:send", { groupId, message: data })).duplicate).toBe(true);
    for (const emotionType of emotionTypes) {
        const delivery = event(recipient, "group:message");
        expect((await ack(sender, "group:send", { groupId, message: { messageType: "emotion", emotionType, clientMessageId: randomUUID() } })).success).toBe(true);
        expect((await delivery).emotionType).toBe(emotionType);
    }
    expect(recipientEvents).toBe(7); expect(outsiderEvents).toBe(0);
    expect((await ack(outsider, "group:send", { groupId, message: text() })).success).toBe(false);
    expect((await ack(sender, "group:send", { groupId, recipientId: users[1].id, message: text() })).success).toBe(false);
});
test("rechecks membership and account status for already-joined sockets", async () => {
    const sender = await socketClient(0), removed = await socketClient(1);
    await ack(sender, "group:join", { groupId }); await ack(removed, "group:join", { groupId });
    let received = 0; removed.on("group:message", () => received++);
    await GroupMember.deleteOne({ groupId, userId: users[1]._id });
    await ack(sender, "group:send", { groupId, message: text() });
    expect(received).toBe(0); expect((await ack(removed, "group:send", { groupId, message: text() })).success).toBe(false);
    await GroupMember.create({ groupId, userId: users[1]._id }); await ack(removed, "group:join", { groupId });
    await User.updateOne({ _id: users[1]._id }, { status: "suspended" });
    try { await ack(sender, "group:send", { groupId, message: text() }); expect(received).toBe(0); expect((await ack(removed, "group:send", { groupId, message: text() })).success).toBe(false); }
    finally { await User.updateOne({ _id: users[1]._id }, { status: "active" }); }
});
test("new group events notify only its members and automatically join their sockets", async () => {
    const recipient = await socketClient(1), outsider = await socketClient(2);
    let leaked = false; outsider.on("group:created", () => { leaked = true; });
    const createdEvent = event(recipient, "group:created");
    const res = await group({ name: "New real-time circle" });
    expect((await createdEvent).groupId).toBe(res.body.group._id);
    const incoming = event(recipient, "group:message");
    expect((await api("post", `/api/groups/${res.body.group._id}/messages`, text())).status).toBe(201);
    expect((await incoming).groupId).toBe(res.body.group._id); expect(leaked).toBe(false);
});
