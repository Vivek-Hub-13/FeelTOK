export function notificationRows(notifications, tab) {
  const filtered = notifications.filter(row => tab === "unread" ? !row.isRead : tab === "hi-six" ? row.type === "emotion_received" : true);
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
