import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Plus, Search, Send, Users } from "lucide-react";
import { useAuth } from "../context/useAuth";
import { useNotifications } from "../context/notificationContext";
import { getGroups, getMessages } from "../services/groupService";
import CreateGroupModal from "../components/CreateGroupModal";
import { RecipientAvatar } from "../components/RecipientSearch";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { toUiEmotionType, toDbEmotionType } from "../utils/emotionUtils";

const time = value => new Date(value).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
const merge = (old, rows) => [...new Map([...old, ...rows].map(row => [row._id, row])).values()]
  .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt) || a._id.localeCompare(b._id));
const sortGroups = rows => rows.sort((a,b) => new Date(b.latestMessage?.createdAt || b.createdAt) - new Date(a.latestMessage?.createdAt || a.createdAt));

export default function Messages() {
  const { user } = useAuth();
  const { socket: sharedSocket } = useNotifications();
  const [params, setParams] = useSearchParams();
  const id = params.get("group") || "";
  const [groups, setGroups] = useState([]);
  const [messages, setMessages] = useState([]);
  const [filter, setFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [error, setError] = useState("");
  const [historyError, setHistoryError] = useState("");
  const [connected, setConnected] = useState(false);
  const [creating, setCreating] = useState(false);
  const [picker, setPicker] = useState(false);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const currentId = useRef(id);
  const bottom = useRef(null);
  const shouldScroll = useRef(true);
  const pending = useRef(null);
  const selected = groups.find(group => group._id === id);
  const choose = groupId => { currentId.current = groupId; setParams({ group: groupId }); setText(""); setPicker(false); setSendError(""); pending.current = null; };

  useEffect(() => {
    let live = true;
    const client = sharedSocket;
    const refresh = async () => {
      const rows = await getGroups();
      if (!live) return;
      setGroups(rows);
      if (client.connected) for (const group of rows) client.emit("group:join", { groupId: group._id }, () => {});
    };
    const onConnect = async (recover = true) => {
      if (!live) return;
      setConnected(true);
      try {
        await refresh();
        if (!recover) return;
        const groupId = currentId.current;
        if (!groupId) return;
        // Join first, then reload history to recover messages missed during disconnect.
        const result = await client.timeout(5000).emitWithAck("group:join", { groupId });
        if (!result.success) return;
        const data = await getMessages(groupId);
        if (live && groupId === currentId.current) setMessages(old => merge(old, data.messages));
      } catch (err) { if (live) setError(err.message); }
      finally { if (live) setLoading(false); }
    };
    const onDisconnect = () => {
      if (!live) return;
      setConnected(false);
    };
    const onError = () => {
      if (!live) return;
      setConnected(false);
    };
    const onCreated = () => { refresh().catch(err => { if (live) setError(err.message); }); };
    const onMessage = message => {
      if (!live) return;
      if (message.groupId === currentId.current) setMessages(old => merge(old, [message]));
      setGroups(old => sortGroups(old.map(group => group._id === message.groupId ? { ...group,
        latestMessage: !group.latestMessage || new Date(message.createdAt) >= new Date(group.latestMessage.createdAt) ? message : group.latestMessage } : group)));
    };
    client.on("connect", onConnect); client.on("disconnect", onDisconnect); client.on("connect_error", onError);
    client.on("group:created", onCreated); client.on("group:message", onMessage);
    // On entry, the selection effect loads history. Only reconnects need recovery.
    if (client.connected) onConnect(false);
    else refresh().catch(err => { if (live) setError(err.message); }).finally(() => { if (live) setLoading(false); });
    return () => {
      live = false;
      client.off("connect", onConnect); client.off("disconnect", onDisconnect); client.off("connect_error", onError);
      client.off("group:created", onCreated); client.off("group:message", onMessage);
    };
  }, [sharedSocket]);

  useEffect(() => {
    currentId.current = id;
    if (!id) return;
    let live = true;
    shouldScroll.current = true;
    const load = async () => {
      setHistoryLoading(true); setHistoryError(""); setMessages([]);
      try {
        if (sharedSocket.connected) {
          const result = await sharedSocket.timeout(5000).emitWithAck("group:join", { groupId: id });
          if (!result.success) throw new Error(result.error);
        }
        const data = await getMessages(id);
        if (live) setMessages(old => merge(old, data.messages));
      } catch (err) { if (live) setHistoryError(err.message || "Could not load messages."); }
      finally { if (live) setHistoryLoading(false); }
    };
    load();
    return () => { live = false; };
  }, [id, sharedSocket]);

  useEffect(() => { if (shouldScroll.current) bottom.current?.scrollIntoView({ block: "nearest" }); }, [messages]);

  const send = async emotion => {
    if (!selected || sending || !connected || (!emotion && !text.trim())) return;
    const groupId = id;
    const payload = emotion ? { messageType: "emotion", emotionType: toDbEmotionType(emotion.id) } : { messageType: "text", content: text };
    const signature = JSON.stringify({ groupId, ...payload });
    if (pending.current?.signature !== signature) pending.current = { signature, clientMessageId: crypto.randomUUID() };
    setSending(true); setSendError(""); shouldScroll.current = true;
    try {
      const result = await sharedSocket.timeout(10000).emitWithAck("group:send", { groupId, message: { ...payload, clientMessageId: pending.current.clientMessageId } });
      if (!result.success) throw new Error(result.error);
      if (currentId.current === groupId) {
        setMessages(old => merge(old, [result.message]));
        if (!emotion) setText("");
        setPicker(false); pending.current = null;
      }
    } catch (err) { if (currentId.current === groupId) setSendError(err.message || "Message was not confirmed. Try again."); }
    finally { setSending(false); }
  };
  const filtered = groups.filter(group => group.name.toLowerCase().includes(filter.toLowerCase()));
  return <div className="text-[#780000]">
    <h1 className="text-2xl font-bold mb-2">Messages</h1>
    <p className="text-xs opacity-70 mb-6">Stay connected with your circles.</p>
    {error && <p role="alert" className="mb-3 text-xs">{error}</p>}
    <div className="grid grid-cols-1 lg:grid-cols-[280px_minmax(0,1fr)] border border-[#780000]/20 rounded-[20px] overflow-hidden bg-[#FBF2E1] lg:h-[min(700px,calc(100vh-220px))] min-h-[520px]">
      <aside className="border-b lg:border-b-0 lg:border-r border-[#780000]/20 flex flex-col min-h-0">
        <div className="p-4 flex items-center justify-between"><h2 className="font-bold text-sm">Group conversations</h2>
          <button aria-label="Create group" onClick={() => setCreating(true)} className="rounded-full bg-[#780000] text-[#FBF2E1] p-2"><Plus size={16} /></button></div>
        <label className="mx-4 mb-3 flex gap-2 items-center rounded-[10px] border border-[#780000]/25 px-3 py-2"><Search size={14} />
          <input aria-label="Search groups" placeholder="Search groups" value={filter} onChange={e => setFilter(e.target.value)} className="w-full min-w-0 text-xs bg-transparent outline-none" /></label>
        <div className="overflow-y-auto max-h-60 lg:max-h-none flex-1 p-2">
          {loading ? <p role="status" className="p-3 text-xs">Loading groups…</p> : !groups.length ? <p className="p-3 text-xs opacity-70">You don’t belong to any groups yet. Create a group to start a conversation.</p> : !filtered.length ? <p className="p-3 text-xs">No matching groups.</p> : null}
          {filtered.map(group => <button key={group._id} onClick={() => choose(group._id)} aria-pressed={id === group._id}
            className={`w-full rounded-[12px] p-3 flex gap-3 text-left mb-1 ${id === group._id ? "bg-[#F3D4AB]" : "hover:bg-[#F3D4AB]/40"}`}>
            <RecipientAvatar user={{ displayName: group.name, avatarUrl: group.avatarUrl }} />
            <span className="min-w-0 flex-1"><span className="flex items-center justify-between gap-2"><span className="font-bold text-xs truncate">{group.name}</span><time className="text-[9px] opacity-70 shrink-0">{group.latestMessage ? time(group.latestMessage.createdAt) : ""}</time></span>
              <span className="block text-[11px] opacity-70 truncate mt-1">{group.latestMessage?.content || "Start your group conversation"}</span></span>
          </button>)}
        </div>
      </aside>
      <section className="flex flex-col min-w-0 min-h-[450px] lg:min-h-0" aria-label="Group chat">
        {!selected ? <div className="flex-1 flex flex-col items-center justify-center p-8 text-center gap-3"><Users size={32} /><p className="text-sm font-bold">Select a group</p><p className="text-xs opacity-70">Choose a circle to open its conversation.</p>{historyError && <p role="alert" className="text-xs">{historyError}</p>}</div> : <>
          <header className="p-4 border-b border-[#780000]/15 flex gap-3 items-center"><RecipientAvatar user={{ displayName: selected.name, avatarUrl: selected.avatarUrl }} />
            <div><h2 className="font-bold text-sm">{selected.name}</h2><p className="text-[11px] opacity-70">{selected.memberCount} members</p></div></header>
          <div className="flex-1 overflow-y-auto p-4 space-y-4 max-h-[55vh] lg:max-h-none" role="log" aria-label="Group messages" aria-live="polite"
            onScroll={e => { const el = e.currentTarget; shouldScroll.current = el.scrollHeight - el.scrollTop - el.clientHeight < 80; }}>
            {historyLoading && <p role="status" className="text-xs text-center opacity-70">Loading messages…</p>}
            {historyError && <p role="alert" className="text-xs text-center">{historyError}</p>}
            {!historyLoading && !historyError && !messages.length && <p className="text-xs text-center opacity-70 py-8">No messages yet. Say hello to your circle.</p>}
            {messages.map(message => {
              const own = message.senderId === user._id;
              const emotion = message.messageType === "emotion" && HI_SIX.find(item => item.id === toUiEmotionType(message.emotionType));
              return <div key={message._id} className={`flex ${own ? "justify-end" : "justify-start"}`}><div className="max-w-[85%] sm:max-w-[75%]">
                {(!own || emotion) && <p className="text-[10px] font-bold mb-1">{message.sender?.displayName || "Former member"}</p>}
                <div style={emotion ? { backgroundColor: emotion.color } : undefined} className={`rounded-[16px] p-3 text-xs whitespace-pre-wrap break-words ${emotion ? "text-[#780000] flex items-center gap-3" : own ? "bg-[#780000] text-[#FBF2E1] rounded-br-sm" : "bg-[#F3D4AB] rounded-bl-sm"}`}>
                  {emotion ? <><EmotionCharacter id={emotion.id} size={48} /><span className="font-bold">{emotion.label}</span></> : message.content}</div>
                <time dateTime={message.createdAt} title={new Date(message.createdAt).toLocaleString()} className={`block text-[9px] opacity-60 mt-1 ${own ? "text-right" : ""}`}>{new Date(message.createdAt).toLocaleDateString([], { month: "short", day: "numeric" })} · {time(message.createdAt)}</time>
              </div></div>;
            })}<div ref={bottom} />
          </div>
          <div className="border-t border-[#780000]/15 p-4">
            {!connected && <p role="status" className="text-[11px] mb-2">Connecting to group chat…</p>}
            {sendError && <p role="alert" className="text-xs mb-2">{sendError}</p>}
            {picker && <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 mb-3" aria-label="Hi Six emotions">{HI_SIX.map(emotion => <button key={emotion.id} disabled={sending || !connected || !!historyError} onClick={() => send(emotion)} aria-label={`Send ${emotion.label}`} className="flex flex-col items-center gap-1 text-[9px] font-bold rounded-[10px] p-2 hover:bg-[#F3D4AB] disabled:opacity-40"><EmotionCharacter id={emotion.id} size={32} />{emotion.label}</button>)}</div>}
            <form onSubmit={e => { e.preventDefault(); send(); }} className="flex items-center gap-2">
              <button type="button" aria-expanded={picker} onClick={() => setPicker(!picker)} disabled={sending || !connected || !!historyError} className="text-xs font-bold rounded-[10px] bg-[#F3D4AB] px-3 py-3 shrink-0 disabled:opacity-40">Hi Six</button>
              <input aria-label="Group message" placeholder="Write a message…" maxLength={2000} value={text} onChange={e => setText(e.target.value)} disabled={sending || !!historyError} className="min-w-0 w-full border border-[#780000]/25 rounded-[10px] p-3 text-xs outline-none focus:ring-2 focus:ring-[#780000]" />
              <button aria-label="Send message" disabled={sending || !connected || !text.trim() || !!historyError} className="rounded-[10px] bg-[#780000] text-[#FBF2E1] p-3 disabled:opacity-40"><Send size={16} /></button>
            </form>
          </div>
        </>}
      </section>
    </div>
    {creating && <CreateGroupModal onClose={() => setCreating(false)} onCreated={group => { setGroups(old => [group, ...old.filter(row => row._id !== group._id)]); setCreating(false); choose(group._id); sharedSocket.emit("group:join", { groupId: group._id }, () => {}); }} />}
  </div>;
}
