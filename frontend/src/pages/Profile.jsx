import { useState, useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import EmotionCharacter, { HI_SIX } from "../components/EmotionCharacter";
import { Check } from "lucide-react";
import * as emotionService from "../services/emotionService";

export default function Profile() {
  const { user } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName || user?.name || "Member");
  const [bio, setBio] = useState(user?.bio || "");
  const [saved, setSaved] = useState(false);
  const [emotionCounts, setEmotionCounts] = useState([]);
  const [totalActivities, setTotalActivities] = useState(0);

  useEffect(() => {
    if (user?.displayName || user?.name) {
      setDisplayName(user.displayName || user.name);
    }
    if (user?.bio) {
      setBio(user.bio);
    }
  }, [user]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await emotionService.getEmotionStats();
        if (data?.stats) {
          setEmotionCounts(data.stats);
          const total = data.stats.reduce((acc, curr) => acc + (curr.count || 0), 0);
          setTotalActivities(total);
        }
      } catch (err) {
        console.error("Failed to fetch profile stats:", err);
      }
    };

    fetchStats();
  }, []);

  const handleSave = (e) => {
    e.preventDefault();
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">My profile</h1>
        <p className="text-sm text-[#780000]/80 mt-1">Your feelings. Your personality. Your space.</p>
      </div>

      {/* Cover Banner */}
      <div className="p-8 bg-[#F3D4AB] rounded-[24px] border border-[#780000]/15 relative overflow-hidden flex flex-col sm:flex-row items-center gap-6">
        <div className="w-20 h-20 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-2xl uppercase border-4 border-[#FBF2E1] shrink-0">
          {displayName[0] || "U"}
        </div>
        <div className="text-center sm:text-left">
          <h2 className="text-2xl font-extrabold text-[#780000]">{displayName}</h2>
          <p className="text-xs font-semibold text-[#780000]/70 mt-0.5">{user?.email}</p>
          <p className="text-xs text-[#780000]/90 mt-2 max-w-md">
            {bio || "Welcome to FeelTok! Use your profile to reflect and express yourself."}
          </p>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-5 bg-white rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            Total Hi Six Recorded
          </span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1">{totalActivities}</div>
        </div>
        <div className="p-5 bg-white rounded-[16px] border border-[#780000]/15 text-center">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            Account Status
          </span>
          <div className="text-3xl font-extrabold text-[#780000] mt-1 capitalize">
            {user?.status || "Active"}
          </div>
        </div>
      </div>

      {/* Edit Profile & Received Emotions */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-6 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <h3 className="text-base font-bold text-[#780000]">Edit Profile</h3>
          {saved && (
            <div className="p-3 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-xs rounded-[8px] flex items-center gap-1.5 font-bold">
              <Check size={14} />
              <span>Profile updated!</span>
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[#780000] mb-1">Display name</label>
              <input
                type="text"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full h-[44px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#780000]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#780000] mb-1">About me</label>
              <textarea
                rows={4}
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Share a short bio..."
                className="w-full p-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs font-medium focus:outline-none focus:ring-1 focus:ring-[#780000] resize-none"
              ></textarea>
            </div>
            <button
              type="submit"
              className="h-[44px] px-6 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[10px] transition-colors"
            >
              Save changes
            </button>
          </form>
        </div>

        {/* Emotion breakdown */}
        <div className="lg:col-span-6 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <h3 className="text-base font-bold text-[#780000]">My Emotion Activity Counts</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {HI_SIX.map((item) => {
              const dbKey = item.id === "thank-you" ? "thank_you" : item.id;
              const matched = emotionCounts.find((s) => s._id === dbKey || s._id === item.id);
              const count = matched ? matched.count : 0;

              return (
                <div
                  key={item.id}
                  className="p-3 rounded-[14px] text-center flex flex-col items-center justify-center border border-[#780000]/15"
                  style={{ backgroundColor: item.color + "30" }}
                >
                  <EmotionCharacter id={item.id} size={42} />
                  <span className="text-lg font-extrabold text-[#780000] mt-1">{count}</span>
                  <span className="text-[10px] font-bold text-[#780000]/80">{item.label}</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
