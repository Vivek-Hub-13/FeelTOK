import { useState, useEffect } from "react";
import EmotionCharacter, { HI_SIX } from "../components/EmotionCharacter";
import { Check, Send } from "lucide-react";
import * as emotionService from "../services/emotionService";

export default function HiSix() {
  const [selectedEmotion, setSelectedEmotion] = useState("love");
  const [recipient, setRecipient] = useState("");
  const [message, setMessage] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [isSending, setIsSending] = useState(false);
  const [history, setHistory] = useState([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState(true);

  const currentEmotion = HI_SIX.find((x) => x.id === selectedEmotion) || HI_SIX[0];

  // Fetch real emotion activities from backend
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await emotionService.getMyEmotions();
        if (data?.emotions) {
          setHistory(data.emotions);
        }
      } catch (err) {
        console.error("Failed to load emotions:", err);
      } finally {
        setIsLoadingHistory(false);
      }
    };

    fetchHistory();
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!message.trim()) return;

    setIsSending(true);
    try {
      const data = await emotionService.createEmotion({
        emotionType: selectedEmotion,
        recipientName: recipient.trim() || "Circle Member",
        message: message.trim(),
        activityDate: new Date()
      });

      if (data?.emotion) {
        setHistory([data.emotion, ...history]);
        setFeedback(`Saved and sent ${currentEmotion.label}!`);
        setMessage("");
        setRecipient("");
        setTimeout(() => setFeedback(null), 3000);
      }
    } catch (err) {
      setFeedback("Failed to save emotion. Please try again.");
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight">
          Send a Hi Six.
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          Six little ways to make someone's day brighter.
        </p>
      </div>

      {/* Cream Feature Banner */}
      <div className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex items-center justify-between overflow-hidden">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            INTENTIONAL OUTREACH
          </span>
          <h2 className="text-xl font-extrabold text-[#780000] mt-1">
            Say more with a feeling.
          </h2>
          <p className="text-xs text-[#780000]/80 mt-1 max-w-md leading-relaxed">
            Sometimes a little gesture means everything. Choose one of the Hi Six emotions to let your circle know you care.
          </p>
        </div>
        <div className="hidden sm:flex items-center -space-x-4 pr-4">
          <EmotionCharacter id="love" size={80} />
          <EmotionCharacter id="gratitude" size={80} />
        </div>
      </div>

      {feedback && (
        <div className="p-4 bg-[#F0D5B2] border border-[#780000]/30 text-[#780000] text-sm rounded-[12px] flex items-center gap-2 font-semibold">
          <Check size={18} />
          <span>{feedback}</span>
        </div>
      )}

      {/* Main Grid: Emotion Picker (Left) & Composer (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Choose your emotion (3x2 grid) */}
        <div className="lg:col-span-7 space-y-4">
          <h3 className="text-base font-bold text-[#780000]">Choose your emotion</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4" role="radiogroup">
            {HI_SIX.map((item) => {
              const isSelected = selectedEmotion === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedEmotion(item.id)}
                  className={`p-4 rounded-[16px] border text-center flex flex-col items-center justify-center transition-all ${
                    isSelected
                      ? "bg-[#F3D4AB] border-2 border-[#780000] shadow-sm"
                      : "bg-[#FBF2E1] border-[#780000]/20 hover:border-[#780000]/40"
                  }`}
                  role="radio"
                  aria-checked={isSelected}
                >
                  <EmotionCharacter id={item.id} size={76} />
                  <span className="text-xs font-bold text-[#780000] mt-2 block">
                    {item.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Composer Form */}
        <div className="lg:col-span-5 bg-[#FBF2E1] p-6 rounded-[20px] border border-[#780000]/20 space-y-4 flex flex-col justify-between">
          <form onSubmit={handleSend} className="space-y-4">
            <h3 className="text-base font-bold text-[#780000]">Make it personal.</h3>

            <div>
              <label className="block text-xs font-semibold text-[#780000] mb-1">
                Recipient name or label:
              </label>
              <input
                type="text"
                value={recipient}
                onChange={(e) => setRecipient(e.target.value)}
                placeholder="e.g. Alex, Mom, or Study Circle"
                className="w-full h-[46px] px-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs font-semibold focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#780000] mb-1">
                Message:
              </label>
              <textarea
                rows={3}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={currentEmotion.message}
                className="w-full p-3 bg-[#FBF2E1] text-[#780000] border border-[#780000]/30 rounded-[10px] text-xs focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/40 resize-none font-medium"
              ></textarea>
            </div>

            <button
              type="submit"
              disabled={isSending}
              className="w-full h-[48px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] font-semibold text-xs rounded-[10px] flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
            >
              {isSending ? "Recording gesture..." : `Record ${currentEmotion.label}`}
              <Send size={14} />
            </button>
          </form>
        </div>
      </div>

      {/* Real Activity History */}
      <div className="space-y-4 pt-4 border-t border-[#780000]/15">
        <h3 className="text-base font-bold text-[#780000]">Your recorded activities</h3>
        {isLoadingHistory ? (
          <p className="text-xs text-[#780000]/60">Loading activities...</p>
        ) : history.length === 0 ? (
          <div className="p-8 bg-white rounded-[16px] border border-[#780000]/15 text-center">
            <p className="text-sm font-semibold text-[#780000]">No activities recorded yet.</p>
            <p className="text-xs text-[#780000]/60 mt-1">
              Select an emotion above and record your first connection!
            </p>
          </div>
        ) : (
          <div className="space-y-2">
            {history.map((row) => {
              const normalizedKey = row.emotionType === "thank_you" ? "thank-you" : row.emotionType;
              const eDef = HI_SIX.find((x) => x.id === normalizedKey) || HI_SIX[0];
              const dateStr = new Date(row.createdAt || row.activityDate).toLocaleDateString(undefined, {
                month: "short",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit"
              });

              return (
                <div
                  key={row._id || row.id}
                  className="p-3.5 bg-white rounded-[14px] border border-[#780000]/15 flex items-center justify-between"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className="w-10 h-10 rounded-[10px] flex items-center justify-center shrink-0"
                      style={{ backgroundColor: eDef.color + "40" }}
                    >
                      <EmotionCharacter id={normalizedKey} size={32} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-[#780000]">
                        {eDef.label} {row.recipientName && <span>· <span className="font-medium text-[#780000]/80">{row.recipientName}</span></span>}
                      </p>
                      <p className="text-[11px] text-[#780000]/80 mt-0.5">{row.message}</p>
                      <p className="text-[10px] text-[#780000]/50 mt-0.5">{dateStr}</p>
                    </div>
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-[#F3D4AB] text-[#780000]">
                    Recorded
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
