export const DEFAULT_NOTIFICATION_PREFERENCES = {
  pauseAll: false,
  emotions: true,
  groupMessages: true,
  groupInvites: true,
  invitations: true,
  inAppToasts: true,
  browserPush: false,
  mutedGroupIds: []
};

export function normalizeNotificationPreferences(raw) {
  const prefs = raw && typeof raw === "object" ? raw : {};
  return {
    pauseAll: typeof prefs.pauseAll === "boolean" ? prefs.pauseAll : DEFAULT_NOTIFICATION_PREFERENCES.pauseAll,
    emotions: typeof prefs.emotions === "boolean" ? prefs.emotions : DEFAULT_NOTIFICATION_PREFERENCES.emotions,
    groupMessages: typeof prefs.groupMessages === "boolean" ? prefs.groupMessages : DEFAULT_NOTIFICATION_PREFERENCES.groupMessages,
    groupInvites: typeof prefs.groupInvites === "boolean" ? prefs.groupInvites : DEFAULT_NOTIFICATION_PREFERENCES.groupInvites,
    invitations: typeof prefs.invitations === "boolean" ? prefs.invitations : DEFAULT_NOTIFICATION_PREFERENCES.invitations,
    inAppToasts: typeof prefs.inAppToasts === "boolean" ? prefs.inAppToasts : DEFAULT_NOTIFICATION_PREFERENCES.inAppToasts,
    browserPush: typeof prefs.browserPush === "boolean" ? prefs.browserPush : DEFAULT_NOTIFICATION_PREFERENCES.browserPush,
    mutedGroupIds: Array.isArray(prefs.mutedGroupIds) ? [...new Set(prefs.mutedGroupIds.map(id => String(id).toLowerCase()))] : []
  };
}

export function notificationRows(notifications, tab) {
  const filtered = notifications.filter(row =>
    tab === "unread"
      ? !row.isRead
      : tab === "hi-six"
        ? row.type === "emotion_received"
        : tab === "groups"
          ? ["group_message", "group_invite"].includes(row.type)
          : true
  );
  const groups = new Map(), rows = [];
  for (const item of filtered) {
    if (item.type === "group_message" && !item.isRead && item.group && item.available) {
      const key = item.group._id;
      if (groups.has(key)) { groups.get(key).ids.push(item._id); continue; }
      const row = { ...item, ids: [item._id], grouped: true };
      groups.set(key, row); rows.push(row);
    } else rows.push({ ...item, ids: [item._id] });
  }
  return rows.sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export function notificationTargetPath(row) {
  if (row?.group && row?.available) return `/messages?group=${row.group._id}`;
  if (row?.type === "system" && row?.referenceType === "invitation" && row?.available) return "/invitations";
  return "/notifications";
}

export function relativeTime(value, now = new Date()) {
  const date = new Date(value), current = new Date(now);
  const seconds = Math.max(0, Math.floor((current - date) / 1000));
  if (seconds < 60) return "Just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const yesterday = new Date(current); yesterday.setDate(yesterday.getDate() - 1);
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days} days ago`;
  return date.toLocaleDateString();
}
