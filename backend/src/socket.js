import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import cookieParser from "cookie-parser";
import mongoose from "mongoose";
import { AUTH_COOKIE } from "./config/auth.js";
import User from "./models/User.js";
import GroupMember from "./models/GroupMember.js";
import { requireMembership, sendMessage } from "./services/groupService.js";
import { presentNotification, deliverNotifications } from "./services/notificationService.js";

// The browser sends the same HTTP-only JWT cookie used by the REST API.
async function authenticate(socket) {
    const payload = jwt.verify(socket.data.token, process.env.JWT_SECRET, {
        algorithms: ["HS256"], issuer: "feeltok", audience: "feeltok-web"
    });
    if (!mongoose.isObjectIdOrHexString(payload.sub) || !Number.isInteger(payload.exp)) throw new Error("Unauthorized");
    const user = await User.findById(payload.sub);
    if (!user || user.status !== "active" || !["user", "admin"].includes(user.role)) throw new Error("Unauthorized");
    return { user, expiresAt: payload.exp * 1000 };
}
export function attachGroupRealtime(server, app) {
    const io = new Server(server, {
        cors: { origin: process.env.CLIENT_URL, credentials: true },
        maxHttpBufferSize: 16 * 1024,
        allowRequest: (req, callback) => callback(null, req.headers.origin === process.env.CLIENT_URL)
    });
    io.use(async (socket, next) => {
        try {
            if (socket.handshake.headers.origin !== process.env.CLIENT_URL) throw new Error("Untrusted origin");
            const req = { headers: socket.handshake.headers };
            cookieParser()(req, {}, () => {});
            socket.data.token = req.cookies?.[AUTH_COOKIE];
            const { user, expiresAt } = await authenticate(socket);
            socket.data.userId = user.id;
            socket.data.expiresAt = expiresAt;
            next();
        } catch { next(new Error("Authentication required.")); }
    });
    const room = id => `group:${id.toString().toLowerCase()}`;
    // Recheck both account and membership at delivery, including sockets joined earlier.
    async function authorizedSockets(groupId) {
        const sockets = await io.in(room(groupId)).fetchSockets();
        const allowed = [];
        for (const socket of sockets) {
            try {
                const { user } = await authenticate(socket);
                await requireMembership(user._id, groupId);
                allowed.push(socket);
            } catch { socket.leave(room(groupId)); }
        }
        return allowed;
    }
    const realtime = {
        async publish(message) {
            for (const socket of await authorizedSockets(message.groupId)) socket.emit("group:message", message);
        },
        async groupCreated(groupId) {
            const members = await GroupMember.find({ groupId }).distinct("userId");
            for (const socket of await io.fetchSockets()) {
                if (!members.some(id => id.toString() === socket.data.userId)) continue;
                try {
                    await authenticate(socket);
                    await requireMembership(socket.data.userId, groupId);
                    await socket.join(room(groupId));
                    socket.emit("group:created", { groupId });
                } catch { /* Unavailable accounts do not receive group events. */ }
            }
        }
    };
    app.set("groupRealtime", realtime);
    const userRoom = id => `user:${id}`;
    const toUser = async (userId, event, payload) => {
        for (const socket of await io.in(userRoom(userId)).fetchSockets()) {
            try {
                const { user } = await authenticate(socket);
                if (user.id === userId.toString()) socket.emit(event, payload);
            } catch { socket.disconnect(true); }
        }
    };
    app.set("notificationRealtime", {
        async created(rows) {
            for (const row of rows) await toUser(row.userId, "notification:new", await presentNotification(row));
        },
        async read(userId, payload) { await toUser(userId, "notification:read", payload); },
        async preferencesUpdated(userId, preferences) { await toUser(userId, "notification:preferences", { preferences }); }
    });
    io.on("connection", socket => {
        // No client subscription API: identity alone chooses the notification room.
        socket.join(userRoom(socket.data.userId));
        const expiry = setTimeout(() => socket.disconnect(true), Math.max(0, socket.data.expiresAt - Date.now()));
        socket.on("disconnect", () => clearTimeout(expiry));
        const handle = operation => async (data, ack) => {
            if (typeof ack !== "function") return;
            try {
                const { user } = await authenticate(socket);
                ack({ success: true, ...await operation(user, data) });
            } catch (error) {
                ack({ success: false, error: [400, 403, 409].includes(error.status) ? error.message : "Unable to complete group request." });
            }
        };
        socket.on("group:join", handle(async (user, data) => {
            await requireMembership(user._id, data?.groupId);
            await socket.join(room(data.groupId));
            return {};
        }));
        socket.on("group:send", handle(async (user, data) => {
            if (!data || Object.keys(data).some(key => !["groupId", "message"].includes(key))) throw Object.assign(new Error("Invalid group message."), { status: 400 });
            const result = await sendMessage(user, data.groupId, data.message);
            if (!result.duplicate) {
                await realtime.publish(result.message);
                await deliverNotifications(app, { type: "group_message", referenceId: result.message._id });
            }
            return result;
        }));
    });
    return io;
}
