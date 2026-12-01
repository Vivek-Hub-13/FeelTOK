import Notification from "../models/Notification.js";
import Emotion from "../models/Emotion.js";
import Message from "../models/Message.js";
import Group from "../models/Group.js";
import GroupMember from "../models/GroupMember.js";
import Invitation from "../models/Invitation.js";
import User from "../models/User.js";

// Resolve references server-side; never trust a caller-supplied navigation target.
export async function presentNotification(doc) {
    const row = doc.toObject ? doc.toObject() : doc;
    const { _id, type, title, body, actorId, referenceId, referenceType, isRead, readAt, createdAt, updatedAt } = row;
    const result = { _id, type, title, body, actorId, referenceId, referenceType, isRead, readAt, createdAt, updatedAt, available: false };
    const actor = actorId && await User.findById(actorId).select("name displayName avatarUrl").lean();
    result.sender = actor ? { _id: actor._id, displayName: actor.displayName || actor.name, avatarUrl: actor.avatarUrl } : null;
    if (type === "emotion_received") {
        const emotion = referenceId && await Emotion.findOne({ _id: referenceId, recipientId: row.userId }).lean();
        if (emotion) {
            result.available = true;
            result.emotion = { emotionType: emotion.emotionType, message: emotion.message, activityDate: emotion.activityDate };
        } else result.body = "This emotion is no longer available.";
    } else if (["group_message", "group_invite"].includes(type)) {
        let groupId;
        if (type === "group_message") {
            const message = referenceId && await Message.findById(referenceId).select("groupId").lean();
            groupId = message?.groupId;
            // Compatibility with records that reference the group directly.
            if (!groupId && referenceType === "group") groupId = referenceId;
        } else if (referenceType === "group") groupId = referenceId;
        const group = groupId && await Group.findOne({ _id: groupId, status: "active" }).select("name avatarUrl").lean();
        if (group && await GroupMember.exists({ groupId, userId: row.userId })) {
            result.available = true;
            result.group = { _id: group._id, name: group.name, avatarUrl: group.avatarUrl };
        } else {
            result.title = "Group activity is no longer available.";
            result.body = "You may no longer belong to this group.";
        }
    } else if (type === "system") {
        if (referenceType === "invitation") {
            const exists = referenceId && await Invitation.exists({ _id: referenceId, issuedBy: row.userId });
            if (exists) {
                result.available = true;
                result.invitation = { _id: referenceId };
            } else {
                result.body = "This invitation record is no longer available.";
            }
        } else {
            result.available = true;
        }
    }
    return result;
}

// Saving is performed by the activity service first. Delivery failure never undoes a
// committed activity: reconnecting clients reload their persisted notification feed.
export async function deliverNotifications(app, filter) {
    const realtime = app?.get("notificationRealtime");
    if (!realtime) return;
    try {
        const rows = await Notification.find(filter).lean();
        await realtime.created(rows);
    } catch (error) { console.error("Notification delivery deferred:", error.name); }
}
