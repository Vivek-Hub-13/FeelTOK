import { useState, useEffect } from "react";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import * as emotionService from "../services/emotionService";
import { groupActivitiesByLocalDay, localMonthRange, toUiEmotionType } from "../utils/emotionUtils";

export default function CalendarPage() {
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());
  const [activitiesMap, setActivitiesMap] = useState({});
  const [loadError, setLoadError] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOffset = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7; // Monday-first

  const monthName = now.toLocaleString("default", { month: "long" });

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const data = await emotionService.getMyEmotions(localMonthRange(currentYear, currentMonth));
        if (data?.emotions) {
          setActivitiesMap(groupActivitiesByLocalDay(data.emotions, currentYear, currentMonth));
        }
      } catch (err) {
        console.error("Failed to fetch calendar activities:", err);
        setLoadError("Unable to load your recorded activities. Please try again later.");
      } finally {
        setIsLoading(false);
      }
    };

    fetchActivities();
  }, [currentMonth, currentYear]);

  const activeDaysCount = Object.keys(activitiesMap).length;
  const selectedActivities = activitiesMap[selectedDay] || [];

  if (isLoading || loadError) {
    return <div className="space-y-6"><h1 className="text-3xl font-extrabold text-[#780000]">Happiness Calendar</h1><p role={loadError ? "alert" : "status"} className="text-sm text-[#780000]">{loadError || "Loading your recorded activities..."}</p></div>;
  }

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
          A LITTLE JOY EVERY DAY
        </span>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
          Happiness Calendar
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          Dates with your recorded Hi Six activities.
        </p>
      </div>

      {/* Top Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-[#780000] text-[#FBF2E1] rounded-[20px] flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider opacity-80">
              Active Days this Month
            </span>
            <div className="text-4xl font-extrabold mt-1">{activeDaysCount} days</div>
            <p className="text-xs text-[#F3D4AB] mt-1">Recorded intentional positive emotions</p>
          </div>
          <div className="w-14 h-14 rounded-full bg-[#F3D4AB]/20 flex items-center justify-center">
            <EmotionCharacter id="thank-you" size={38} />
          </div>
        </div>

        <div className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex items-center justify-between">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
              Current Month
            </span>
            <div className="text-3xl font-extrabold text-[#780000] mt-1">{monthName} {currentYear}</div>
            <p className="text-xs text-[#780000]/70 mt-1">Live tracking of your emotional journey</p>
          </div>
          <div className="w-14 h-14 rounded-full bg-white/60 flex items-center justify-center">
            <EmotionCharacter id="love" size={38} />
          </div>
        </div>
      </div>

      {/* Calendar and activity details */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Calendar Grid (7 cols) */}
        <div className="lg:col-span-8 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#780000]/10">
            <h2 className="text-base font-extrabold text-[#780000]">{monthName} {currentYear}</h2>

          </div>

          <div className="grid grid-cols-7 gap-2 text-center text-xs font-bold text-[#780000]/60 pb-2">
            <span>Mon</span>
            <span>Tue</span>
            <span>Wed</span>
            <span>Thu</span>
            <span>Fri</span>
            <span>Sat</span>
            <span>Sun</span>
          </div>

          <div className="grid grid-cols-7 gap-2">
            {/* Blank offset days */}
            {Array.from({ length: firstDayOffset }).map((_, i) => (
              <div key={`offset-${i}`} className="h-16 rounded-[10px] bg-[#FBF2E1]/40"></div>
            ))}

            {/* Days of month */}
            {Array.from({ length: daysInMonth }).map((_, i) => {
              const day = i + 1;
              const activities = activitiesMap[day] || [];
              const hasActivity = activities.length > 0;
              const emotions = [...new Set(activities.map((activity) => toUiEmotionType(activity.emotionType)))];
              const isSelected = selectedDay === day;
              const isToday = day === now.getDate();

              return (
                <button
                  key={day}
                  type="button"
                  aria-label={`${monthName} ${day}, ${currentYear}, ${activities.length} activities`}
                  aria-pressed={isSelected}
                  aria-current={isToday ? "date" : undefined}
                  onClick={() => setSelectedDay(day)}
                  className={`h-16 rounded-[12px] p-1 flex flex-col items-center justify-between border transition-all ${
                    isSelected
                      ? "bg-[#780000] text-[#FBF2E1] border-[#780000] shadow-sm"
                      : hasActivity
                      ? "bg-[#F3D4AB]/50 border-[#780000]/20 hover:border-[#780000]"
                      : "bg-[#FBF2E1] border-transparent text-[#780000] hover:border-[#780000]/20"
                  } ${isToday ? "ring-2 ring-[#780000]/40" : ""}`}
                >
                  <span className="text-[11px] font-bold">{day}</span>
                  {hasActivity && (
                    <div className="mb-0.5 flex flex-wrap justify-center gap-0.5">
                      {emotions.map((emotion) => (
                        <span key={emotion} title={HI_SIX.find((item) => item.id === emotion)?.label}>
                          <EmotionCharacter id={emotion} size={emotions.length > 1 ? 16 : 22} inverted={isSelected} />
                        </span>
                      ))}
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Legend */}
          <div className="pt-4 border-t border-[#780000]/10 flex flex-wrap gap-4 justify-center text-[11px] font-semibold text-[#780000]">
            {HI_SIX.map((item) => (
              <div key={item.id} className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }}></span>
                <span>{item.label}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Selected day's recorded activities */}
        <div className="lg:col-span-4 p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 space-y-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#780000]">
            Day Details · {monthName} {selectedDay}, {currentYear}
          </h3>

          {selectedActivities.length === 0 ? (
            <div className="p-3 bg-[#FBF2E1] rounded-[14px] border border-[#780000]/15">
              <p className="text-xs font-bold text-[#780000]">No recorded activity for this date</p>
              <p className="text-[11px] text-[#780000]/70">Select an active date or log a new gesture</p>
            </div>
          ) : selectedActivities.map((activity) => {
            const type = toUiEmotionType(activity.emotionType);
            const emotion = HI_SIX.find((item) => item.id === type);
            return (
              <div key={activity._id} className="p-3 bg-[#FBF2E1] rounded-[14px] border border-[#780000]/15 flex items-start gap-3">
                <EmotionCharacter id={type} size={44} />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-[#780000]">{emotion?.label || activity.emotionType}</p>
                  {activity.recipientName && <p className="text-[11px] text-[#780000]/70 break-words">{activity.recipientName}</p>}
                  <p className="text-xs text-[#780000] whitespace-pre-wrap break-words mt-1">{activity.message}</p>
                  <p className="text-[11px] text-[#780000]/70 mt-1">
                    {new Date(activity.activityDate).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
