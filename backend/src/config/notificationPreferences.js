export const DEFAULT_NOTIFICATION_PREFERENCES = Object.freeze({
    pauseAll: false,
    emotions: true,
    groupMessages: true,
    groupInvites: true,
    invitations: true,
    inAppToasts: true,
    browserPush: false,
    mutedGroupIds: []
});

export function normalizeNotificationPreferences(raw) {
    const prefs = raw && typeof raw === "object" ? raw : {};
    const muted = Array.isArray(prefs.mutedGroupIds)
        ? [...new Set(prefs.mutedGroupIds.map((id) => String(id).toLowerCase()))]
        : [];
    return {
        pauseAll: typeof prefs.pauseAll === "boolean" ? prefs.pauseAll : DEFAULT_NOTIFICATION_PREFERENCES.pauseAll,
        emotions: typeof prefs.emotions === "boolean" ? prefs.emotions : DEFAULT_NOTIFICATION_PREFERENCES.emotions,
        groupMessages: typeof prefs.groupMessages === "boolean" ? prefs.groupMessages : DEFAULT_NOTIFICATION_PREFERENCES.groupMessages,
        groupInvites: typeof prefs.groupInvites === "boolean" ? prefs.groupInvites : DEFAULT_NOTIFICATION_PREFERENCES.groupInvites,
        invitations: typeof prefs.invitations === "boolean" ? prefs.invitations : DEFAULT_NOTIFICATION_PREFERENCES.invitations,
        inAppToasts: typeof prefs.inAppToasts === "boolean" ? prefs.inAppToasts : DEFAULT_NOTIFICATION_PREFERENCES.inAppToasts,
        browserPush: typeof prefs.browserPush === "boolean" ? prefs.browserPush : DEFAULT_NOTIFICATION_PREFERENCES.browserPush,
        mutedGroupIds: muted
    };
}

export function shouldNotifyUser(user, type, { groupId } = {}) {
    const prefs = normalizeNotificationPreferences(user?.notificationPreferences);
    if (prefs.pauseAll) return false;
    const normalizedGroupId = groupId ? String(groupId).toLowerCase() : null;
    if (type === "emotion_received") return prefs.emotions;
    if (type === "group_message") {
        return prefs.groupMessages && (!normalizedGroupId || !prefs.mutedGroupIds.includes(normalizedGroupId));
    }
    if (type === "group_invite") {
        return prefs.groupInvites && (!normalizedGroupId || !prefs.mutedGroupIds.includes(normalizedGroupId));
    }
    if (type === "system") return prefs.invitations;
    return true;
}
