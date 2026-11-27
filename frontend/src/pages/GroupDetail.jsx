import { Link, useParams } from "react-router-dom";
import EmotionCharacter from "../components/EmotionCharacter";
import { Send, ArrowLeft, Heart } from "lucide-react";

export default function GroupDetail() {
  const { id } = useParams();

  const groupInfo = {
    name: id ? id.replace("-", " ").replace(/\b\w/g, l => l.toUpperCase()) : "Positive Vibes",
    description: "A little positivity every day with your trusted circle.",
    members: 8
  };

  const activities = [
    {
      id: 1,
      sender: "Riya Patel",
      time: "20m ago",
      text: "Just wanted to share a little gratitude today. Hope everyone is feeling good!",
      emotion: "gratitude"
    },
    {
      id: 2,
      sender: "Sam Taylor",
      time: "1h ago",
      text: "Hope everyone is having a lovely day! Thinking of our group.",
      emotion: "love"
    }
  ];

  return (
    <div className="space-y-6">
      <Link to="/groups" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780000] hover:underline">
        <ArrowLeft size={16} />
        <span>Back to All circles</span>
      </Link>

      {/* Large Pastel Header */}
      <div className="p-8 bg-[#F3D4AB] rounded-[24px] border border-[#780000]/15 flex items-center justify-between">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            CIRCLE SPACE
          </span>
          <h1 className="text-3xl font-extrabold text-[#780000] mt-1">{groupInfo.name}</h1>
          <p className="text-xs text-[#780000]/80 mt-1 max-w-lg">{groupInfo.description}</p>
          <div className="mt-4 text-xs font-bold text-[#780000]">
            {groupInfo.members} authorized members
          </div>
        </div>

        <Link
          to="/hi-six"
          className="px-4 py-2.5 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[10px] flex items-center gap-2 transition-colors shrink-0"
        >
          <Heart size={16} />
          <span>Send Hi Six to circle</span>
        </Link>
      </div>

      {/* Circle Activity Feed */}
      <div className="space-y-4">
        <h2 className="text-base font-bold text-[#780000]">Circle Activity</h2>

        {activities.map((act) => (
          <div
            key={act.id}
            className="p-5 bg-white rounded-[16px] border border-[#780000]/15 space-y-3"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs uppercase">
                  {act.sender[0]}
                </div>
                <div>
                  <span className="text-xs font-bold text-[#780000]">{act.sender}</span>
                  <span className="text-[11px] text-[#780000]/60 ml-2">{act.time}</span>
                </div>
              </div>

              {act.emotion && (
                <div className="flex items-center gap-1.5 px-2.5 py-1 bg-[#FBF2E1] rounded-full text-xs font-bold text-[#780000]">
                  <EmotionCharacter id={act.emotion} size={18} />
                  <span className="capitalize">{act.emotion}</span>
                </div>
              )}
            </div>

            <p className="text-xs text-[#780000] leading-relaxed pl-10">
              {act.text}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}
