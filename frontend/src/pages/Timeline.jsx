import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowDownUp, Clock } from "lucide-react";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { toUiEmotionType } from "../utils/emotionUtils";
import * as emotionService from "../services/emotionService";

function formatDayHeading(dateValue) {
  const date = new Date(dateValue);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const startOfTarget = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const diffDays = Math.round((startOfToday - startOfTarget) / 86400000);

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  return date.toLocaleDateString(undefined, {
    weekday: "long",
    year: "numeric",
    month: "short",
    day: "numeric"
  });
}

export default function Timeline() {
  const [activities, setActivities] = useState([]);
  const [order, setOrder] = useState("asc");
  const [scope, setScope] = useState("all");
  const [emotionFilter, setEmotionFilter] = useState("all");
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;
    const fetchTimeline = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const params = { order, scope };
        if (emotionFilter !== "all") {
          params.emotionType = emotionFilter;
        }
        const data = await emotionService.getMyEmotions(params);
        if (mounted && data?.emotions) {
          setActivities(data.emotions);
        }
      } catch (err) {
        if (mounted) {
          setLoadError(err.message || "Unable to load your emotional timeline.");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    fetchTimeline();
    return () => {
      mounted = false;
    };
  }, [order, scope, emotionFilter]);

  const groupedDays = useMemo(() => {
    const groups = [];
    const indexByDay = new Map();

    for (const item of activities) {
      const date = new Date(item.activityDate);
      const dayKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
      if (!indexByDay.has(dayKey)) {
        indexByDay.set(dayKey, groups.length);
        groups.push({
          dayKey,
          label: formatDayHeading(item.activityDate),
          items: []
        });
      }
      groups[indexByDay.get(dayKey)].items.push(item);
    }

    return groups;
  }, [activities]);

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            CHRONOLOGICAL ACTIVITY LOG
          </span>
          <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
            Emotional Timeline
          </h1>
          <p className="text-sm text-[#780000]/80 mt-1">
            Follow your Hi Six emotional moments in chronological order over time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setOrder((prev) => (prev === "asc" ? "desc" : "asc"))}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-[12px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] text-xs font-bold transition-colors"
        >
          <ArrowDownUp size={15} />
          {order === "asc" ? "Chronological (Oldest first)" : "Latest first"}
        </button>
      </div>

      {/* Scope and Hi Six Filter Controls */}
      <div className="p-5 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="inline-flex rounded-[12px] bg-[#FBF2E1] p-1 border border-[#780000]/15" role="group" aria-label="Activity direction">
            {[
              { id: "all", label: "All Activities" },
              { id: "sent", label: "Sent" },
              { id: "received", label: "Received" }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`px-3.5 py-1.5 rounded-[9px] text-xs font-bold transition-colors ${
                  scope === tab.id
                    ? "bg-[#780000] text-[#FBF2E1]"
                    : "text-[#780000] hover:bg-[#F3D4AB]/50"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <span className="text-xs font-semibold text-[#780000]/70 inline-flex items-center gap-1.5">
            <Clock size={14} />
            {activities.length} {activities.length === 1 ? "activity" : "activities"}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setEmotionFilter("all")}
            className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              emotionFilter === "all"
                ? "bg-[#780000] text-[#FBF2E1] border-[#780000]"
                : "bg-[#FBF2E1]/70 text-[#780000] border-[#780000]/15 hover:border-[#780000]/40"
            }`}
          >
            All Emotions
          </button>
          {HI_SIX.map((item) => {
            const active = emotionFilter === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setEmotionFilter(item.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                  active
                    ? "bg-[#780000] text-[#FBF2E1] border-[#780000]"
                    : "bg-[#FBF2E1]/70 text-[#780000] border-[#780000]/15 hover:border-[#780000]/40"
                }`}
              >
                <EmotionCharacter id={item.id} size={16} inverted={active} />
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Timeline Content */}
      {isLoading ? (
        <p role="status" className="text-sm text-[#780000]/75">Loading chronological timeline...</p>
      ) : loadError ? (
        <p role="alert" className="p-4 rounded-[14px] bg-[#F0D5B2] text-sm text-[#780000] font-semibold">
          {loadError}
        </p>
      ) : activities.length === 0 ? (
        <div className="p-10 bg-white rounded-[20px] border border-[#780000]/15 text-center space-y-3">
          <p className="text-base font-bold text-[#780000]">No emotional activities match this view yet.</p>
          <p className="text-xs text-[#780000]/70">
            Send a Hi Six gesture on the Dashboard to see your chronological timeline grow.
          </p>
          <Link
            to="/dashboard"
            className="inline-block px-4 py-2 rounded-[10px] bg-[#780000] text-[#FBF2E1] text-xs font-bold hover:bg-[#5f0000] transition-colors"
          >
            Go to Dashboard
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {groupedDays.map((group) => (
            <div key={group.dayKey} className="space-y-4">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#F3D4AB] border border-[#780000]/15 text-xs font-extrabold text-[#780000]">
                <span>{group.label}</span>
                <span className="text-[11px] font-semibold text-[#780000]/70">
                  ({group.items.length})
                </span>
              </div>

              <ol className="relative ml-4 pl-6 border-l-2 border-[#780000]/20 space-y-4">
                {group.items.map((row) => {
                  const uiType = toUiEmotionType(row.emotionType);
                  const def = HI_SIX.find((item) => item.id === uiType) || HI_SIX[0];
                  const timeStr = new Date(row.activityDate).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit"
                  });
                  const isReceived = row.direction === "received";

                  return (
                    <li key={row._id} className="relative">
                      <span
                        className="absolute -left-[35px] top-4 w-4 h-4 rounded-full border-2 border-[#780000]"
                        style={{ backgroundColor: def.color }}
                        aria-hidden="true"
                      />
                      <div className="p-4 bg-white rounded-[16px] border border-[#780000]/15 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <div className="flex items-start gap-3">
                          <div
                            className="w-11 h-11 rounded-[12px] flex items-center justify-center shrink-0"
                            style={{ backgroundColor: def.color + "40" }}
                          >
                            <EmotionCharacter id={uiType} size={32} />
                          </div>
                          <div className="space-y-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-xs font-extrabold text-[#780000]">
                                {def.label}
                              </span>
                              <span
                                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                                  isReceived
                                    ? "bg-[#F29AB7]/35 text-[#780000]"
                                    : "bg-[#F3D4AB] text-[#780000]"
                                }`}
                              >
                                {isReceived
                                  ? `From ${row.senderName || "Circle member"}`
                                  : row.recipientName
                                    ? `To ${row.recipientName}`
                                    : "Recorded"}
                              </span>
                            </div>
                            <p className="text-xs text-[#780000]/85 whitespace-pre-wrap break-words leading-relaxed">
                              {row.message}
                            </p>
                          </div>
                        </div>

                        <time
                          dateTime={row.activityDate}
                          className="text-[11px] font-bold text-[#780000]/65 shrink-0 sm:text-right"
                        >
                          {timeStr}
                        </time>
                      </div>
                    </li>
                  );
                })}
              </ol>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
