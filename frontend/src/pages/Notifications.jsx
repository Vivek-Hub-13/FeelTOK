import { useState } from "react";
import EmotionCharacter from "../components/EmotionCharacter";
import { Check } from "lucide-react";

export default function Notifications() {
  const [notifications, setNotifications] = useState([
    {
      id: 1,
      sender: "Alex Morgan",
      action: "sent you Love",
      emotion: "love",
      time: "Just now",
      body: "I'm thinking of you and sending a little Hi Six.",
      isRead: false,
    },
    {
      id: 2,
      sender: "Riya Patel",
      action: "sent you Gratitude",
      emotion: "gratitude",
      time: "20 min ago",
      body: "Thank you for the help on the project yesterday!",
      isRead: false,
    },
    {
      id: 3,
      sender: "Sam Taylor",
      action: "sent you Thank you",
      emotion: "thank-you",
      time: "1 hour ago",
      body: "Always grateful for your kindness.",
      isRead: true,
    },
    {
      id: 4,
      sender: "Positive Vibes",
      action: "New circle activity",
      emotion: "appreciation",
      time: "2 hours ago",
      body: "Riya shared a new message in the circle.",
      isRead: true,
    },
  ]);

  const markAllAsRead = () => {
    setNotifications(notifications.map((n) => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">Notifications</h1>
          <p className="text-sm text-[#780000]/80 mt-1">Little moments from your people.</p>
        </div>

        {unreadCount > 0 && (
          <button
            onClick={markAllAsRead}
            className="text-xs font-bold text-[#780000] underline hover:opacity-80"
          >
            Mark all as read
          </button>
        )}
      </div>

      {/* Summary Tile */}
      <div className="p-4 bg-[#F3D4AB] rounded-[16px] border border-[#780000]/15 flex items-center justify-between">
        <span className="text-xs font-bold text-[#780000]">
          {unreadCount > 0 ? `${unreadCount} unread notification(s)` : "All caught up!"}
        </span>
      </div>

      {/* Notification Rows */}
      <div className="space-y-3">
        {notifications.map((n) => (
          <div
            key={n.id}
            className={`p-4 rounded-[16px] border border-[#780000]/15 flex items-start gap-4 transition-colors ${
              n.isRead ? "bg-white" : "bg-[#F0D5B2]"
            }`}
          >
            <div className="w-10 h-10 rounded-[12px] bg-[#FBF2E1] flex items-center justify-center shrink-0">
              <EmotionCharacter id={n.emotion} size={28} />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between">
                <p className="text-xs font-bold text-[#780000]">
                  {n.sender} <span className="font-normal opacity-80">{n.action}</span>
                </p>
                <span className="text-[10px] text-[#780000]/60">{n.time}</span>
              </div>
              <p className="text-xs text-[#780000]/80 mt-1 leading-relaxed">{n.body}</p>
            </div>

            {!n.isRead && (
              <span className="w-2 h-2 rounded-full bg-[#780000] shrink-0 mt-2"></span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
