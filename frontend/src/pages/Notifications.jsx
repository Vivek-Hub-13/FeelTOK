import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, SlidersHorizontal, Ticket } from "lucide-react";
import { useNotifications } from "../context/notificationContext";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { RecipientAvatar } from "../components/RecipientSearch";
import { toUiEmotionType } from "../utils/emotionUtils";
import { notificationRows, notificationTargetPath, relativeTime } from "../utils/notificationUtils";

export default function Notifications() {
  const { notifications, loading, error: loadError, unreadCount, markRead, markAllRead, preferences } = useNotifications();
  const [tab, setTab] = useState("all");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const navigate = useNavigate();
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  const rows = notificationRows(notifications, tab);
  const select = async row => {
    if (busy) return;
    setBusy(true); setError("");
    try {
      if (!row.isRead) await markRead(row.ids);
      if (row.emotion && row.available) setDetails(row);
      else if (row.available) {
        const target = notificationTargetPath(row);
        if (target !== "/notifications") navigate(target);
      }
    } catch (err) { setError(err.message || "Could not update notification."); }
    finally { setBusy(false); }
  };
  const readAll = async () => {
    setBusy(true); setError("");
    try { await markAllRead(); } catch (err) { setError(err.message || "Could not mark notifications as read."); }
    finally { setBusy(false); }
  };
  return (
    <div className="space-y-6 text-[#780000]">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div><h1 className="text-3xl font-extrabold tracking-tight">Notifications</h1>
          <p className="text-sm opacity-80 mt-1">Stay connected to the moments that matter.</p></div>
        <div className="flex flex-wrap items-center gap-2">
          <Link to="/notifications/preferences" className="flex items-center gap-2 text-xs font-bold border border-[#780000]/30 rounded-[10px] px-4 py-3 hover:bg-[#F3D4AB]/60"><SlidersHorizontal size={16} />Preferences</Link>
          <button onClick={readAll} disabled={busy || !unreadCount || loading} className="flex items-center gap-2 text-xs font-bold border border-[#780000]/30 rounded-[10px] px-4 py-3 hover:bg-[#F3D4AB]/60 disabled:opacity-40"><CheckCheck size={16} />Mark all as read</button>
        </div>
      </div>
      {preferences?.pauseAll && (
        <div className="p-4 rounded-[16px] bg-[#F3D4AB] border border-[#780000]/20 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs font-semibold">Notifications are currently paused. New incoming alerts are muted until you resume them.</p>
          <Link to="/notifications/preferences" className="text-xs font-bold underline">Manage preferences</Link>
        </div>
      )}
      <div role="tablist" aria-label="Notification filters" className="flex gap-2 border-b border-[#780000]/15 pb-3 flex-wrap">
        {[["all", "All Activity"], ["unread", `Unread · ${unreadCount}`], ["hi-six", "Hi Six"], ["groups", "Circles & Messages"]].map(([key, label]) => <button key={key} role="tab" id={`notification-tab-${key}`} aria-controls="notification-panel" aria-selected={tab === key} onClick={() => setTab(key)} className={`px-4 py-2 rounded-[10px] text-xs font-bold ${tab === key ? "bg-[#780000] text-[#FBF2E1]" : "hover:bg-[#F3D4AB]/60"}`}>{label}</button>)}
      </div>
      {(error || loadError) && <p role="alert" className="text-xs">{error || loadError}</p>}
      <section role="tabpanel" id="notification-panel" aria-labelledby={`notification-tab-${tab}`} className="space-y-3">
        <h2 className="text-xs font-bold uppercase tracking-wider opacity-70">Recent activity</h2>
        {loading ? <p role="status" className="text-xs">Loading notifications…</p> : !rows.length ? <div className="p-8 bg-white rounded-[20px] border border-[#780000]/15 text-center space-y-3"><Bell size={28} className="mx-auto opacity-60" /><p className="text-sm font-bold">{tab === "unread" ? "You’re all caught up." : tab === "hi-six" ? "No Hi Six notifications yet." : tab === "groups" ? "No circle or message notifications yet." : "No notifications yet."}</p><p className="text-xs opacity-70">Your activity will appear here.</p></div> : <ul className="space-y-3">
          {rows.map(row => {
            const emotion = row.emotion && HI_SIX.find(item => item.id === toUiEmotionType(row.emotion.emotionType));
            const title = row.grouped ? `${row.group.name} has ${row.ids.length === 1 ? "a new message" : `${row.ids.length} new messages`}.` : row.title;
            return <li key={row._id}><button onClick={() => select(row)} disabled={busy} className={`w-full p-4 rounded-[16px] border border-[#780000]/15 flex gap-4 text-left transition-colors hover:bg-[#F3D4AB]/70 disabled:opacity-60 ${row.isRead ? "bg-white" : "bg-[#F0D5B2]"}`}>
              <span className="w-12 h-12 shrink-0 rounded-full flex items-center justify-center" style={{ backgroundColor: emotion ? `${emotion.color}55` : "#FBF2E1" }}>
                {emotion ? <EmotionCharacter id={emotion.id} size={40} /> : row.group ? <RecipientAvatar user={{ displayName: row.group.name, avatarUrl: row.group.avatarUrl }} /> : row.type === "system" && row.referenceType === "invitation" ? <Ticket size={22} /> : <Bell size={22} />}
              </span>
              <span className="flex-1 min-w-0"><span className="block text-xs font-bold break-words">{title}</span><span className="block text-xs opacity-75 mt-1 whitespace-pre-wrap break-words">{row.body}</span><time dateTime={row.createdAt} title={new Date(row.createdAt).toLocaleString()} className="block text-[11px] opacity-60 mt-2">{relativeTime(row.createdAt, now)}</time></span>
              {!row.isRead && <span className="text-[10px] font-bold self-start rounded-full bg-[#780000] text-[#FBF2E1] px-2 py-1">New</span>}
            </button></li>;
          })}
        </ul>}
      </section>
      {details && <EmotionDetails row={details} onClose={() => setDetails(null)} />}
    </div>
  );
}

function EmotionDetails({ row, onClose }) {
  const dialog = useRef(null);
  const emotion = HI_SIX.find(item => item.id === toUiEmotionType(row.emotion.emotionType));
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.showModal();
    return () => previous?.focus();
  }, []);
  return <dialog ref={dialog} onCancel={event => { event.preventDefault(); onClose(); }} aria-labelledby="emotion-details-title" className="m-auto max-w-[440px] w-[calc(100%-32px)] rounded-[20px] bg-[#FBF2E1] text-[#780000] p-6 border border-[#780000]/20 backdrop:bg-black/30">
    <div className="space-y-4">{emotion && <EmotionCharacter id={emotion.id} size={80} />}<h2 id="emotion-details-title" className="text-xl font-bold">{emotion?.label || "Hi Six"} from {row.sender?.displayName || "Former user"}</h2><p className="text-sm whitespace-pre-wrap break-words">{row.emotion.message}</p><p className="text-xs opacity-70">{new Date(row.emotion.activityDate).toLocaleString()}</p><button autoFocus onClick={onClose} className="bg-[#780000] text-[#FBF2E1] rounded-[10px] px-4 py-2 text-xs font-bold">Close</button></div>
  </dialog>;
}
