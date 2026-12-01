import { useEffect, useRef, useState } from "react";
import RecipientSearch, { RecipientAvatar } from "./RecipientSearch";
import { createGroup } from "../services/groupService";

export default function CreateGroupModal({ onClose, onCreated }) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [members, setMembers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const dialog = useRef(null);
  useEffect(() => {
    const previous = document.activeElement;
    dialog.current?.showModal();
    return () => previous?.focus();
  }, []);
  const submit = async event => {
    event.preventDefault();
    if (busy) return;
    setBusy(true); setError("");
    try { onCreated(await createGroup({ name, description, memberIds: members.map(member => member._id) })); }
    catch (err) { setError(err.message || "Could not create group."); setBusy(false); }
  };
  const inputClass = "w-full rounded-[10px] border border-[#780000]/30 bg-[#FBF2E1] p-3 text-xs outline-none focus:ring-2 focus:ring-[#780000]";
  return (
    <dialog ref={dialog} onCancel={event => { event.preventDefault(); if (!busy) onClose(); }} aria-labelledby="create-group-title"
      className="m-auto w-[min(480px,calc(100%-32px))] max-h-[90vh] overflow-y-auto rounded-[20px] border border-[#780000]/20 bg-[#FBF2E1] text-[#780000] p-6 backdrop:bg-black/30">
      <form onSubmit={submit} className="space-y-4">
        <h2 id="create-group-title" className="text-xl font-bold">Create a group</h2>
        <label className="block text-xs font-semibold">Group name
          <input autoFocus required minLength={2} maxLength={100} value={name} disabled={busy} onChange={e => setName(e.target.value)} className={`${inputClass} mt-1`} />
        </label>
        <label className="block text-xs font-semibold">Description (optional)
          <textarea maxLength={1000} value={description} disabled={busy} onChange={e => setDescription(e.target.value)} className={`${inputClass} mt-1 resize-none`} rows={2} />
        </label>
        <RecipientSearch key={members.length} label="Find members:" value={null} disabled={busy || members.length >= 50}
          onChange={member => { if (member) setMembers(previous => previous.some(row => row._id === member._id) ? previous : [...previous, member]); }} />
        <p className="text-xs opacity-70">Select at least one other member. You are included automatically.</p>
        <ul aria-label="Selected members" className="flex flex-wrap gap-2">
          {members.map(member => <li key={member._id} className="flex items-center gap-2 rounded-[10px] bg-[#F3D4AB] p-2 text-xs">
            <RecipientAvatar user={member} /><span>{member.displayName}</span>
            <button type="button" disabled={busy} onClick={() => setMembers(previous => previous.filter(row => row._id !== member._id))} aria-label={`Remove ${member.displayName}`} className="font-bold px-1">×</button>
          </li>)}
        </ul>
        {error && <p role="alert" className="text-xs">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" disabled={busy} onClick={onClose} className="text-xs font-bold px-4 py-3">Cancel</button>
          <button disabled={busy || name.trim().length < 2 || !members.length} className="bg-[#780000] text-[#FBF2E1] rounded-[10px] px-4 py-3 text-xs font-bold disabled:opacity-40">{busy ? "Creating…" : "Create Group"}</button>
        </div>
      </form>
    </dialog>
  );
}
