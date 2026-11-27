import { useState, useEffect } from "react";
import EmotionCharacter, { HI_SIX } from "../components/EmotionCharacter";
import { ChevronLeft, ChevronRight } from "lucide-react";
import * as emotionService from "../services/emotionService";

export default function CalendarPage() {
  const [selectedDay, setSelectedDay] = useState(new Date().getDate());
  const [reflectionNote, setReflectionNote] = useState("");
  const [savedFeedback, setSavedFeedback] = useState(false);
  const [activitiesMap, setActivitiesMap] = useState({});

  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth(); // 0-indexed
  const daysInMonth = new Date(currentYear, currentMonth + 1, 0).getDate();
  const firstDayOffset = (new Date(currentYear, currentMonth, 1).getDay() + 6) % 7; // Monday-first

  const monthName = now.toLocaleString("default", { month: "long" });

  useEffect(() => {
    const fetchActivities = async () => {
      try {
        const data = await emotionService.getMyEmotions();
        if (data?.emotions) {
          const map = {};
          data.emotions.forEach((e) => {
            const d = new Date(e.activityDate || e.createdAt);
            if (d.getMonth() === currentMonth && d.getFullYear() === currentYear) {
              const dayNum = d.getDate();
              map[dayNum] = e.emotionType === "thank_you" ? "thank-you" : e.emotionType;
            }
          });
          setActivitiesMap(map);
        }
      } catch (err) {
        console.error("Failed to fetch calendar activities:", err);
      }
    };

    fetchActivities();
  }, [currentMonth, currentYear]);

  const handleSaveReflection = (e) => {
    e.preventDefault();
    setSavedFeedback(true);
    setTimeout(() => setSavedFeedback(false), 2500);
  };

  const activeDaysCount = Object.keys(activitiesMap).length;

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

      {/* Calendar & Reflection Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Calendar Grid (7 cols) */}
        <div className="lg:col-span-8 p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
          <div className="flex items-center justify-between pb-2 border-b border-[#780000]/10">
            <h2 className="text-base font-extrabold text-[#780000]">{monthName} {currentYear}</h2>
            <div className="flex items-center gap-1">
              <button className="p-1 rounded hover:bg-[#F0D5B2] text-[#780000]" aria-label="Previous month">
                <ChevronLeft size={18} />
              </button>
              <button className="p-1 rounded hover:bg-[#F0D5B2] text-[#780000]" aria-label="Next month">
                <ChevronRight size={18} />
              </button>
            </div>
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
              const hasActivity = activitiesMap[day];
              const isSelected = selectedDay === day;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setSelectedDay(day)}
                  className={`h-16 rounded-[12px] p-1 flex flex-col items-center justify-between border transition-all ${
                    isSelected
                      ? "bg-[#780000] text-[#FBF2E1] border-[#780000] shadow-sm"
                      : hasActivity
                      ? "bg-[#F3D4AB]/50 border-[#780000]/20 hover:border-[#780000]"
                      : "bg-[#FBF2E1] border-transparent text-[#780000] hover:border-[#780000]/20"
                  }`}
                >
                  <span className="text-[11px] font-bold">{day}</span>
                  {hasActivity && (
                    <div className="mb-0.5">
                      <EmotionCharacter id={hasActivity} size={22} inverted={isSelected} />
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

        {/* Selected Day Reflection */}
        <div className="lg:col-span-4 p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 space-y-4">
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-[#780000]">
            Day Details · {monthName} {selectedDay}, {currentYear}
          </h3>

          <div className="p-3 bg-[#FBF2E1] rounded-[14px] border border-[#780000]/15 flex items-center gap-3">
            <EmotionCharacter id={activitiesMap[selectedDay] || "love"} size={44} />
            <div>
              <p className="text-xs font-bold text-[#780000]">
                {activitiesMap[selectedDay]
                  ? `${activitiesMap[selectedDay].toUpperCase()} recorded`
                  : "No recorded activity for this date"}
              </p>
              <p className="text-[11px] text-[#780000]/70">
                {activitiesMap[selectedDay] ? "Intentional gesture logged" : "Select an active date or log a new gesture"}
              </p>
            </div>
          </div>

          <form onSubmit={handleSaveReflection} className="space-y-3">
            <label className="block text-xs font-bold text-[#780000]">
              Personal reflection:
            </label>
            <textarea
              rows={4}
              value={reflectionNote}
              onChange={(e) => setReflectionNote(e.target.value)}
              placeholder="Reflect on your feelings today..."
              className="w-full p-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 resize-none font-medium"
            ></textarea>

            <button
              type="submit"
              className="w-full h-[40px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[8px] transition-colors"
            >
              {savedFeedback ? "Reflection saved!" : "Save reflection"}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
