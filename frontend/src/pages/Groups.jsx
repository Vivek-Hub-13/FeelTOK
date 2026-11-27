import { Link } from "react-router-dom";
import { ArrowUpRight, Sun, Coffee, Heart, Leaf } from "lucide-react";

export default function Groups() {
  const circles = [
    {
      id: "positive-vibes",
      name: "Positive Vibes",
      icon: Sun,
      color: "#F4D36D",
      members: 8,
      description: "A little positivity every day."
    },
    {
      id: "daily-connect",
      name: "Daily Connect",
      icon: Coffee,
      color: "#F2B77C",
      members: 12,
      description: "Stay close, even from far away."
    },
    {
      id: "inner-circle",
      name: "Inner Circle",
      icon: Heart,
      color: "#F29AB7",
      members: 6,
      description: "A space for the people who matter."
    },
    {
      id: "mindful-moments",
      name: "Mindful Moments",
      icon: Leaf,
      color: "#A5C9A5",
      members: 10,
      description: "Slow down and enjoy the present."
    }
  ];

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
          YOUR PEOPLE, YOUR SPACE
        </span>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
          Your circles.
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          Meaningful connections grow together.
        </p>
      </div>

      {/* Feature banner */}
      <div className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-extrabold text-[#780000]">Find your little corner.</h2>
          <p className="text-xs text-[#780000]/80 mt-1">
            Share feelings, words, and conversations with your circles in private spaces.
          </p>
        </div>
      </div>

      {/* 2-Column Circle Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {circles.map((circle) => {
          const Icon = circle.icon;
          return (
            <Link
              key={circle.id}
              to={`/groups/${circle.id}`}
              className="group p-6 bg-white rounded-[20px] border border-[#780000]/15 hover:border-[#780000] transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <div
                    className="w-12 h-12 rounded-[14px] flex items-center justify-center text-[#780000]"
                    style={{ backgroundColor: circle.color }}
                  >
                    <Icon size={24} />
                  </div>
                  <ArrowUpRight size={20} className="text-[#780000]/40 group-hover:text-[#780000] transition-colors" />
                </div>
                <h3 className="text-lg font-bold text-[#780000]">{circle.name}</h3>
                <p className="text-xs text-[#780000]/70 mt-1">{circle.description}</p>
              </div>

              <div className="mt-6 pt-4 border-t border-[#780000]/10 flex items-center justify-between text-xs font-semibold text-[#780000]/70">
                <span>{circle.members} active members</span>
                <span className="text-[#780000] font-bold group-hover:underline">Open Circle →</span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
