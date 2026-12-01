import api from "./api";

export async function getMyNotifications() {
  const response = await api.get("/notifications");
  return response.data.notifications;
}

export const markNotificationsRead = async ids => (await api.patch("/notifications/read", { ids })).data;
export const markAllNotificationsRead = async () => (await api.patch("/notifications/read-all")).data;

export async function getNotificationPreferences() {
  const response = await api.get("/notifications/preferences");
  return response.data.preferences;
}

export async function updateNotificationPreferences(preferences) {
  const response = await api.patch("/notifications/preferences", preferences);
  return response.data.preferences;
}
