import { useState, useEffect } from "react";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import * as emotionService from "../services/emotionService";
import { toDbEmotionType } from "../utils/emotionUtils";

export default function EmotionsIndex() {
  const [stats, setStats] = useState([]);
  const [loadError, setLoadError] = useState("");
  const totalCount = stats.reduce((total, row) => total + (row.count || 0), 0);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await emotionService.getEmotionStats();
        if (data?.stats) {
          setStats(data.stats);
        }
      } catch (err) {
        console.error("Failed to fetch emotion stats:", err);
        setLoadError("Unable to load your recorded activities. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchStats();
  }, []);

  if (isLoading || loadError) {
    return <div className="space-y-6"><h1 className="text-3xl font-extrabold text-[#780000]">Emotions Index</h1><p role={loadError ? "alert" : "status"} className="text-sm text-[#780000]">{loadError || "Loading your recorded activities..."}</p></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
          YOUR EMOTIONAL JOURNEY
        </span>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
          Emotions Index
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          Aggregated breakdown of your recorded Hi Six activities.
        </p>
      </div>

      {/* Top Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-[#780000] text-[#FBF2E1] rounded-[20px] flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">
              Total Recorded Activities
            </span>
            <div className="text-4xl font-extrabold mt-1">{totalCount}</div>
            <p className="text-xs text-[#F3D4AB] mt-1">Across all Hi Six categories</p>
          </div>
          <div className="w-16 h-16 rounded-full bg-[#F3D4AB]/20 border-2 border-[#F3D4AB] flex items-center justify-center">
            <EmotionCharacter id="love" size={40} />
          </div>
        </div>

        <div className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex flex-col justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            Active Emotional Categories
          </span>
          <div className="text-3xl font-extrabold text-[#780000] mt-2">{stats.filter((row) => row.count > 0).length} / {HI_SIX.length}</div>
          <p className="text-xs text-[#780000]/70 mt-1">Intentional gestures recorded</p>
        </div>
      </div>

      {/* Real Breakdown */}
      <div className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-6">
        <h2 className="text-lg font-bold text-[#780000]">Emotion Distribution</h2>

        {totalCount === 0 && (
          <div className="p-8 text-center text-xs text-[#780000]/60">
            No emotions recorded yet. Go to <span className="font-bold text-[#780000]">Hi Six</span> to log your first gesture.
          </div>
        )}
        <div className="space-y-4">
          {HI_SIX.map((e) => {
            const normalizedDbKey = toDbEmotionType(e.id);
            const matched = stats.find((s) => s._id === normalizedDbKey || s._id === e.id);
            const count = matched ? matched.count : 0;
            const percentage = totalCount > 0 ? Math.round((count / totalCount) * 100) : 0;

            return (
              <div key={e.id} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs font-bold text-[#780000]">
                  <div className="flex items-center gap-2">
                    <EmotionCharacter id={e.id} size={20} />
                    <span>{e.label}</span>
                  </div>
                  <span>{count} ({percentage}%)</span>
                </div>
                <div className="w-full h-3 bg-[#F0D5B2]/60 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${percentage}%`,
                      backgroundColor: e.color,
                    }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
