import { useState, useEffect } from "react";
import { Ticket, Copy, Check } from "lucide-react";
import EmotionCharacter from "../components/EmotionCharacter";
import api from "../services/api";

export default function Invitations() {
  const [generatedCode, setGeneratedCode] = useState(null);
  const [copied, setCopied] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [invites, setInvites] = useState([]);
  const [isLoadingList, setIsLoadingList] = useState(true);

  // Fetch real invitations from backend
  const fetchInvitations = async () => {
    try {
      const res = await api.get("/invitations/my");
      if (res.data?.invitations) {
        setInvites(res.data.invitations);
      }
    } catch (err) {
      console.error("Failed to load user invitations:", err);
    } finally {
      setIsLoadingList(false);
    }
  };

  useEffect(() => {
    fetchInvitations();
  }, []);

  const handleGenerate = async () => {
    setIsLoading(true);
    try {
      const res = await api.post("/invitations/generate");
      if (res.data?.invitation) {
        setGeneratedCode(res.data.invitation.code);
        setInvites([res.data.invitation, ...invites]);
      }
    } catch (err) {
      console.error("Generate invitation error:", err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopy = (text) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const availableCount = invites.filter((x) => !x.isUsed).length;
  const redeemedCount = invites.filter((x) => x.isUsed).length;

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
          GOOD THINGS GROW TOGETHER
        </span>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
          Invite your people.
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          A little invitation can start something meaningful.
        </p>
      </div>

      {/* Feature Banner */}
      <div className="p-8 bg-[#F3D4AB] rounded-[24px] border border-[#780000]/15 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#780000]">Someone belongs in your circle.</h2>
          <p className="text-xs text-[#780000]/80 mt-1 max-w-md">
            Create a personal invitation code to share with a friend, classmate, or family member.
          </p>
          <button
            onClick={handleGenerate}
            disabled={isLoading}
            className="mt-4 px-5 py-2.5 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[10px] transition-colors disabled:opacity-50"
          >
            {isLoading ? "Generating..." : "Generate invitation"}
          </button>
        </div>

        <div className="hidden sm:flex items-center -space-x-3 pr-4">
          <EmotionCharacter id="love" size={72} />
          <EmotionCharacter id="thank-you" size={72} />
        </div>
      </div>

      {/* Generated Code Reveal */}
      {generatedCode && (
        <div className="p-6 bg-white rounded-[20px] border-2 border-[#780000] flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
              NEW INVITATION CODE
            </span>
            <div className="text-3xl font-mono font-extrabold text-[#780000] mt-1 tracking-wider">
              {generatedCode}
            </div>
            <p className="text-xs text-[#780000]/70 mt-1">Valid for one-time registration within 14 days.</p>
          </div>
          <button
            onClick={() => handleCopy(generatedCode)}
            className="px-4 py-2 bg-[#F3D4AB] text-[#780000] hover:bg-[#780000] hover:text-[#FBF2E1] text-xs font-bold rounded-[8px] flex items-center gap-1.5 transition-colors"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
            <span>{copied ? "Copied!" : "Copy code"}</span>
          </button>
        </div>
      )}

      {/* Summary Tiles */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-5 bg-[#F0D5B2] rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">Created</span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1">{invites.length}</div>
        </div>
        <div className="p-5 bg-[#F0D5B2] rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">Redeemed</span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1">{redeemedCount}</div>
        </div>
        <div className="p-5 bg-[#F0D5B2] rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">Available</span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1">{availableCount}</div>
        </div>
      </div>

      {/* Real History Table */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
        <h3 className="text-base font-bold text-[#780000]">Your Issued Invitations</h3>
        {isLoadingList ? (
          <p className="text-xs text-[#780000]/60">Loading invitations...</p>
        ) : invites.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#780000]/60">
            You haven't generated any invitations yet. Click "Generate invitation" to invite your first connection.
          </div>
        ) : (
          <div className="divide-y divide-[#780000]/10">
            {invites.map((row) => {
              const isAvailable = !row.isUsed;
              const dateCreated = new Date(row.createdAt).toLocaleDateString();

              return (
                <div key={row._id || row.code} className="py-3.5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-[10px] bg-[#F3D4AB] flex items-center justify-center text-[#780000]">
                      <Ticket size={18} />
                    </div>
                    <div>
                      <span className="font-mono text-sm font-bold text-[#780000]">{row.code}</span>
                      <p className="text-[11px] text-[#780000]/60">Created on {dateCreated}</p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span
                      className={`text-xs font-bold px-2.5 py-1 rounded-full ${
                        isAvailable
                          ? "bg-[#A5C9A5]/40 text-[#780000]"
                          : "bg-[#F0D5B2] text-[#780000]/70"
                      }`}
                    >
                      {isAvailable ? "Available" : "Redeemed"}
                    </span>
                    {isAvailable && (
                      <button
                        onClick={() => handleCopy(row.code)}
                        className="p-1.5 text-[#780000] hover:bg-[#F3D4AB] rounded"
                        title="Copy code"
                      >
                        <Copy size={16} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
