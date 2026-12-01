import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { io } from "socket.io-client";
import api from "../services/api";
import {
  getMyNotifications,
  markNotificationsRead,
  markAllNotificationsRead,
  getNotificationPreferences,
  updateNotificationPreferences
} from "../services/notificationService";
import { NotificationContext } from "./notificationContext";
import { useAuth } from "./useAuth";
import { normalizeNotificationPreferences, notificationTargetPath } from "../utils/notificationUtils";

const getBrowserPermission = () => {
  if (typeof window === "undefined" || !("Notification" in window)) return "unsupported";
  return window.Notification.permission;
};

export default function NotificationProvider({ children }) {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [socket] = useState(() => io(new URL(api.defaults.baseURL, window.location.origin).origin, { withCredentials: true, autoConnect: false }));
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [preferences, setPreferences] = useState(() => normalizeNotificationPreferences(user?.notificationPreferences));
  const [preferencesLoading, setPreferencesLoading] = useState(false);
  const [toasts, setToasts] = useState([]);
  const [browserPermission, setBrowserPermission] = useState(getBrowserPermission);
  const reads = useRef(new Map());
  const toastTimers = useRef(new Map());
  const prefsRef = useRef(preferences);
  const locationRef = useRef(location);
  const navigateRef = useRef(navigate);

  useEffect(() => { prefsRef.current = preferences; }, [preferences]);
  useEffect(() => { locationRef.current = location; }, [location]);
  useEffect(() => { navigateRef.current = navigate; }, [navigate]);

  const dismissToast = useCallback(id => {
    const timer = toastTimers.current.get(id);
    if (timer) {
      clearTimeout(timer);
      toastTimers.current.delete(id);
    }
    setToasts(old => old.filter(item => item._id !== id));
  }, []);

  const applyReads = useCallback(result => {
    for (const id of result.ids) reads.current.set(id, result.readAt);
    setNotifications(old => old.map(row => reads.current.has(row._id) ? { ...row, isRead: true, readAt: reads.current.get(row._id) } : row));
    const readSet = new Set(result.ids);
    setToasts(old => old.filter(item => !readSet.has(item._id)));
  }, []);

  useEffect(() => {
    let live = true;
    const timers = toastTimers.current;
    const merge = (old, incoming) => [...new Map([...old, ...incoming].map(row => [row._id,
      reads.current.has(row._id) ? { ...row, isRead: true, readAt: reads.current.get(row._id) } : row])).values()]
      .sort((a,b) => new Date(b.createdAt) - new Date(a.createdAt) || b._id.localeCompare(a._id));

    const refresh = async () => {
      try {
        const [rows, serverPrefs] = await Promise.all([
          getMyNotifications(),
          getNotificationPreferences().catch(() => null)
        ]);
        if (!live) return;
        // Read status is monotonic; a slower initial fetch cannot undo a read event.
        for (const row of rows) if (row.isRead) reads.current.set(row._id, row.readAt);
        setNotifications(old => merge(old, rows));
        if (serverPrefs) setPreferences(normalizeNotificationPreferences(serverPrefs));
        setError("");
      } catch (err) { if (live) setError(err.message || "Could not load notifications."); }
      finally { if (live) setLoading(false); }
    };

    const isViewingActiveGroup = row => {
      if (row.type !== "group_message" || !row.group?._id) return false;
      const current = locationRef.current;
      if (current.pathname !== "/messages") return false;
      const activeGroup = new URLSearchParams(current.search).get("group");
      return activeGroup === row.group._id && document.visibilityState === "visible";
    };

    const showIncomingPush = row => {
      const currentPrefs = prefsRef.current;
      if (currentPrefs.pauseAll || isViewingActiveGroup(row)) return;

      if (currentPrefs.inAppToasts) {
        setToasts(old => [row, ...old.filter(item => item._id !== row._id)].slice(0, 3));
        const existingTimer = timers.get(row._id);
        if (existingTimer) clearTimeout(existingTimer);
        timers.set(row._id, setTimeout(() => {
          timers.delete(row._id);
          if (live) setToasts(old => old.filter(item => item._id !== row._id));
        }, 6000));
      }

      if (currentPrefs.browserPush && typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "granted") {
        try {
          const browserNote = new window.Notification(row.title, {
            body: row.body,
            tag: row._id
          });
          browserNote.onclick = () => {
            window.focus();
            browserNote.close();
            navigateRef.current(notificationTargetPath(row));
          };
        } catch { /* Browser notification blocked or unsupported in this context. */ }
      }
    };

    const onNew = row => {
      if (!live) return;
      setNotifications(old => merge(old, [row]));
      if (!row.isRead && !reads.current.has(row._id)) {
        showIncomingPush(row);
      }
    };
    const onRead = result => { if (live) applyReads(result); };
    const onPreferences = payload => {
      if (live && payload?.preferences) {
        setPreferences(normalizeNotificationPreferences(payload.preferences));
      }
    };
    const onError = err => { if (err.message === "Authentication required.") window.dispatchEvent(new Event("feeltok:unauthorized")); };
    const onDisconnect = reason => { if (reason === "io server disconnect") window.dispatchEvent(new Event("feeltok:unauthorized")); };
    socket.on("connect", refresh);
    socket.on("notification:new", onNew);
    socket.on("notification:read", onRead);
    socket.on("notification:preferences", onPreferences);
    socket.on("connect_error", onError);
    socket.on("disconnect", onDisconnect);
    refresh(); socket.connect();
    const onVisible = () => {
      setBrowserPermission(getBrowserPermission());
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      live = false;
      for (const timer of timers.values()) clearTimeout(timer);
      timers.clear();
      document.removeEventListener("visibilitychange", onVisible);
      socket.off("connect", refresh); socket.off("notification:new", onNew); socket.off("notification:read", onRead);
      socket.off("notification:preferences", onPreferences);
      socket.off("connect_error", onError); socket.off("disconnect", onDisconnect); socket.disconnect();
    };
  }, [socket, applyReads]);

  const markRead = async ids => {
    for (let i = 0; i < ids.length; i += 1000) applyReads(await markNotificationsRead(ids.slice(i, i + 1000)));
  };
  const markAllRead = async () => applyReads(await markAllNotificationsRead());

  const updatePreferences = async patch => {
    setPreferencesLoading(true);
    try {
      const updated = await updateNotificationPreferences(patch);
      const normalized = normalizeNotificationPreferences(updated);
      setPreferences(normalized);
      return normalized;
    } finally {
      setPreferencesLoading(false);
    }
  };

  const requestBrowserPush = async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setBrowserPermission("unsupported");
      return { permission: "unsupported", preferences: prefsRef.current };
    }
    const permission = window.Notification.permission === "granted"
      ? "granted"
      : await window.Notification.requestPermission();
    setBrowserPermission(permission);
    if (permission === "granted") {
      const updated = await updatePreferences({ browserPush: true });
      return { permission, preferences: updated };
    }
    if (prefsRef.current.browserPush) {
      const updated = await updatePreferences({ browserPush: false });
      return { permission, preferences: updated };
    }
    return { permission, preferences: prefsRef.current };
  };

  return <NotificationContext.Provider value={{
    socket,
    notifications,
    loading,
    error,
    markRead,
    markAllRead,
    unreadCount: notifications.filter(row => !row.isRead).length,
    preferences,
    preferencesLoading,
    updatePreferences,
    toasts,
    dismissToast,
    browserPermission,
    requestBrowserPush
  }}>{children}</NotificationContext.Provider>;
}
