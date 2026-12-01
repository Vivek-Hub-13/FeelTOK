import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { getGroups } from "../services/groupService";
import CreateGroupModal from "../components/CreateGroupModal";
import { RecipientAvatar } from "../components/RecipientSearch";

export default function Groups() {
  const [groups, setGroups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [creating, setCreating] = useState(false);
  const navigate = useNavigate();
  useEffect(() => {
    let live = true;
    getGroups().then(rows => { if (live) setGroups(rows); }).catch(err => { if (live) setError(err.message); }).finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, []);
  return <div className="text-[#780000] space-y-6">
    <div className="flex items-center justify-between gap-3"><h1 className="text-2xl font-bold">Your circles</h1><button onClick={() => setCreating(true)} className="bg-[#780000] text-[#FBF2E1] text-xs font-bold rounded-[10px] px-4 py-3">Create group</button></div>
    {loading && <p role="status" className="text-xs">Loading circles…</p>}
    {error && <p role="alert" className="text-xs">{error}</p>}
    {!loading && !error && !groups.length && <p className="text-sm opacity-70">You don’t belong to any groups yet.</p>}
    <div className="grid sm:grid-cols-2 gap-4">{groups.map(group => <Link key={group._id} to={`/messages?group=${group._id}`} className="rounded-[20px] border border-[#780000]/20 p-5 flex gap-3 hover:bg-[#F3D4AB]/40">
      <RecipientAvatar user={{ displayName: group.name, avatarUrl: group.avatarUrl }} /><div className="min-w-0"><h2 className="font-bold text-sm break-words">{group.name}</h2><p className="text-xs mt-1 opacity-70">{group.memberCount} members</p>{group.description && <p className="text-xs mt-2 break-words">{group.description}</p>}</div>
    </Link>)}</div>
    {creating && <CreateGroupModal onClose={() => setCreating(false)} onCreated={group => navigate(`/messages?group=${group._id}`)} />}
  </div>;
}
