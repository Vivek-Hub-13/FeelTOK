import { useState } from "react";
import { Link } from "react-router-dom";
import EmotionCharacter from "../components/EmotionCharacter";
import { Send, Heart, Search } from "lucide-react";

export default function Messages() {
  const [selectedConversation, setSelectedConversation] = useState("alex");
  const [inputText, setInputText] = useState("");

  const contacts = [
    { id: "alex", name: "Alex Morgan", time: "Now", lastMessage: "Thank you for being there!" },
    { id: "riya", name: "Riya Patel", time: "1h", lastMessage: "Sending love to you and family." },
    { id: "sam", name: "Sam Taylor", time: "2h", lastMessage: "See you at the coffee shop." },
  ];

  const [messages, setMessages] = useState([
    { id: 1, sender: "alex", type: "text", text: "Hi! How was your weekend?" },
    { id: 2, sender: "me", type: "text", text: "It was really restful, thank you for checking in!" },
    {
      id: 3,
      sender: "alex",
      type: "emotion",
      emotion: "love",
      text: "I'm thinking of you and sending a little Hi Six."
    },
    { id: 4, sender: "me", type: "text", text: "Always here for you! Made my morning." },
  ]);

  const handleSend = (e) => {
    e.preventDefault();
    if (!inputText.trim()) return;

    setMessages([
      ...messages,
      { id: Date.now(), sender: "me", type: "text", text: inputText.trim() }
    ]);
    setInputText("");
  };

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-[#780000] tracking-tight">Messages</h1>
        <p className="text-xs text-[#780000]/70">Keep the conversation going in your private circles.</p>
      </div>

      {/* Desktop Split Layout (35% list, 65% conversation panel) */}
      <div className="bg-white rounded-[20px] border border-[#780000]/15 overflow-hidden flex h-[620px]">
        {/* Contact list */}
        <div className="w-[35%] border-r border-[#780000]/15 flex flex-col bg-[#FBF2E1]/30">
          <div className="p-3.5 border-b border-[#780000]/10">
            <div className="relative">
              <input
                type="text"
                placeholder="Search conversations..."
                className="w-full h-[38px] pl-9 pr-3 bg-white text-[#780000] border border-[#780000]/20 rounded-[8px] text-xs placeholder:text-[#780000]/40 focus:outline-none focus:ring-1 focus:ring-[#780000]"
              />
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#780000]/50" />
            </div>
          </div>

          <div className="flex-1 overflow-y-auto divide-y divide-[#780000]/10">
            {contacts.map((c) => {
              const isSelected = selectedConversation === c.id;
              return (
                <button
                  key={c.id}
                  onClick={() => setSelectedConversation(c.id)}
                  className={`w-full p-4 flex items-start gap-3 text-left transition-colors ${
                    isSelected ? "bg-[#F3D4AB]" : "hover:bg-[#FBF2E1]"
                  }`}
                >
                  <div className="w-10 h-10 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs shrink-0">
                    {c.name[0]}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-[#780000] truncate">{c.name}</span>
                      <span className="text-[10px] text-[#780000]/60 shrink-0">{c.time}</span>
                    </div>
                    <p className="text-[11px] text-[#780000]/70 truncate mt-0.5">{c.lastMessage}</p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Conversation panel */}
        <div className="flex-1 flex flex-col bg-[#FBF2E1]">
          {/* Top chat bar */}
          <div className="h-[60px] border-b border-[#780000]/15 px-6 flex items-center justify-between bg-white shrink-0">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-[#780000] text-[#FBF2E1] flex items-center justify-center font-bold text-xs">
                A
              </div>
              <span className="text-sm font-bold text-[#780000]">Alex Morgan</span>
            </div>
            <Link
              to="/hi-six"
              className="text-xs font-bold text-[#780000] hover:underline flex items-center gap-1"
            >
              <Heart size={14} />
              <span>Send Hi Six</span>
            </Link>
          </div>

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-6 space-y-4">
            <div className="text-center">
              <span className="px-3 py-1 bg-[#F0D5B2] text-[#780000] rounded-full text-[10px] font-bold">
                Today
              </span>
            </div>

            {messages.map((m) => {
              const isMe = m.sender === "me";

              if (m.type === "emotion") {
                return (
                  <div key={m.id} className="flex justify-start">
                    <div className="p-4 bg-[#F29AB7] rounded-[16px] max-w-sm space-y-2 text-[#780000]">
                      <span className="text-[10px] font-bold uppercase tracking-wider bg-white/70 px-2 py-0.5 rounded-full inline-block">
                        A little Hi Six
                      </span>
                      <div className="flex items-center gap-3">
                        <EmotionCharacter id={m.emotion} size={50} inverted={true} />
                        <div>
                          <p className="text-xs font-extrabold uppercase">Sending Love</p>
                          <p className="text-xs font-medium mt-0.5">{m.text}</p>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              }

              return (
                <div key={m.id} className={`flex ${isMe ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-md px-4 py-2.5 rounded-[16px] text-xs font-medium leading-relaxed ${
                      isMe
                        ? "bg-[#780000] text-[#FBF2E1] rounded-br-sm"
                        : "bg-[#F0D5B2] text-[#780000] rounded-bl-sm"
                    }`}
                  >
                    {m.text}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Composer */}
          <form onSubmit={handleSend} className="p-4 bg-white border-t border-[#780000]/15 flex items-center gap-2">
            <Link
              to="/hi-six"
              className="p-2 text-[#780000] hover:bg-[#F3D4AB]/60 rounded-lg transition-colors"
              title="Add Hi Six Gesture"
            >
              <Heart size={18} />
            </Link>
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              placeholder="Write a message..."
              className="flex-1 h-[42px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/20 rounded-[10px] text-xs focus:outline-none focus:ring-1 focus:ring-[#780000] placeholder:text-[#780000]/40 font-medium"
            />
            <button
              type="submit"
              className="h-[42px] px-4 bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] rounded-[10px] text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <span>Send</span>
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
