import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import api from "../services/api";
import { getMyNotifications, markNotificationsRead, markAllNotificationsRead } from "../services/notificationService";
import { NotificationContext } from "./notificationContext";

export default function NotificationProvider({ children }) {
  const [socket] = useState(() => io(new URL(api.defaults.baseURL, window.location.origin).origin, { withCredentials: true, autoConnect: false }));
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const reads = useRef(new Map());
  const applyReads = result => {
    for (const id of result.ids) reads.current.set(id, result.readAt);
    setNotifications(old => old.map(row => reads.current.has(row._id) ? { ...row, isRead: true, readAt: reads.current.get(row._id) } : row));
  };
  useEffect(() => {
    let live = true;
    const merge = (old, incoming) => [...new Map([...old, ...incoming].map(row => [row._id,
      reads.current.has(row._id) ? { ...row, isRead: true, readAt: reads.current.get(row._id) } : row])).values()]
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt) || b._id.localeCompare(a._id));
    const refresh = async () => {
      try {
        const rows = await getMyNotifications();
        if (!live) return;
        // Read status is monotonic; a slower initial fetch cannot undo a read event.
        for (const row of rows) if (row.isRead) reads.current.set(row._id, row.readAt);
        setNotifications(old => merge(old, rows)); setError("");
      } catch (err) { if (live) setError(err.message || "Could not load notifications."); }
      finally { if (live) setLoading(false); }
    };
    const onNew = row => { if (live) setNotifications(old => merge(old, [row])); };
    const onRead = result => { if (live) applyReads(result); };
    const onError = err => { if (err.message === "Authentication required.") window.dispatchEvent(new Event("feeltok:unauthorized")); };
    const onDisconnect = reason => { if (reason === "io server disconnect") window.dispatchEvent(new Event("feeltok:unauthorized")); };
    socket.on("connect", refresh);
    socket.on("notification:new", onNew);
    socket.on("notification:read", onRead);
    socket.on("connect_error", onError);
    socket.on("disconnect", onDisconnect);
    refresh(); socket.connect();
    const onVisible = () => { if (document.visibilityState === "visible") refresh(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      document.removeEventListener("visibilitychange", onVisible);
      socket.off("connect", refresh); socket.off("notification:new", onNew); socket.off("notification:read", onRead);
      socket.off("connect_error", onError); socket.off("disconnect", onDisconnect); socket.disconnect();
    };
  }, [socket]);
  const markRead = async ids => {
    for (let i = 0; i < ids.length; i += 1000) applyReads(await markNotificationsRead(ids.slice(i, i + 1000)));
  };
  const markAllRead = async () => applyReads(await markAllNotificationsRead());
  return <NotificationContext.Provider value={{ socket, notifications, loading, error, markRead, markAllRead,
    unreadCount: notifications.filter(row => !row.isRead).length }}>{children}</NotificationContext.Provider>;
}
