import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { BookOpen, Pin, PinOff, Send, Sparkles, Trash2 } from "lucide-react";
import EmotionCharacter from "./EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { toUiEmotionType } from "../utils/emotionUtils";
import * as emotionBlockService from "../services/emotionBlockService";

export default function EmotionsBlock({
  initialEmotion = "love",
  compact = false,
  onUsePrompt
}) {
  const navigate = useNavigate();
  const safeInitial = HI_SIX.some((item) => item.id === initialEmotion) ? initialEmotion : "love";
  const [selectedId, setSelectedId] = useState(safeInitial);
  const [expression, setExpression] = useState("");
  const [selectedPrompt, setSelectedPrompt] = useState("");
  const [blocks, setBlocks] = useState([]);
  const [isLoading, setIsLoading] = useState(!compact);
  const [isSaving, setIsSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState("");
  const [errorMessage, setErrorMessage] = useState("");

  const activeEmotion = HI_SIX.find((item) => item.id === selectedId) || HI_SIX[0];

  useEffect(() => {
    if (compact) return undefined;
    let mounted = true;
    const loadBlocks = async () => {
      try {
        const data = await emotionBlockService.getEmotionBlocks();
        if (mounted && data?.blocks) {
          setBlocks(data.blocks);
        }
      } catch (err) {
        if (mounted) {
          setErrorMessage(err.message || "Unable to load your positive expression blocks.");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };
    loadBlocks();
    return () => {
      mounted = false;
    };
  }, [compact]);

  const handleApplyPrompt = (promptText) => {
    setSelectedPrompt(promptText);
    setExpression(promptText);
    setErrorMessage("");
    if (onUsePrompt) {
      onUsePrompt(activeEmotion.id, promptText);
    }
  };

  const handleUseInHiSix = (emotionId, text) => {
    if (onUsePrompt) {
      onUsePrompt(emotionId, text);
      return;
    }
    const params = new URLSearchParams({
      emotion: emotionId,
      message: text
    });
    navigate(`/dashboard?${params.toString()}`);
  };

  const handleSaveExpression = async (e) => {
    e.preventDefault();
    if (isSaving || !expression.trim()) return;

    setIsSaving(true);
    setErrorMessage("");
    setStatusMessage("");
    try {
      const data = await emotionBlockService.createEmotionBlock({
        emotionType: activeEmotion.id,
        prompt: selectedPrompt,
        expression: expression.trim()
      });
      if (data?.block) {
        setBlocks((prev) => [data.block, ...prev]);
        setExpression("");
        setSelectedPrompt("");
        setStatusMessage(`Saved a ${activeEmotion.label} expression block.`);
        setTimeout(() => setStatusMessage(""), 3000);
      }
    } catch (err) {
      setErrorMessage(err.message || "Could not save your positive expression.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleTogglePin = async (id) => {
    try {
      const data = await emotionBlockService.togglePinEmotionBlock(id);
      if (data?.block) {
        setBlocks((prev) =>
          prev
            .map((item) => (item._id === id ? data.block : item))
            .sort((a, b) => Number(b.isPinned) - Number(a.isPinned) || new Date(b.createdAt) - new Date(a.createdAt))
        );
      }
    } catch (err) {
      setErrorMessage(err.message || "Could not update pinned state.");
    }
  };

  const handleDelete = async (id) => {
    try {
      await emotionBlockService.deleteEmotionBlock(id);
      setBlocks((prev) => prev.filter((item) => item._id !== id));
    } catch (err) {
      setErrorMessage(err.message || "Could not remove expression block.");
    }
  };

  return (
    <section
      aria-label="Emotions Block"
      className="p-6 bg-white rounded-[20px] border border-[#780000]/15 space-y-6"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#780000]/70">
            <Sparkles size={13} />
            POSITIVE EXPRESSION BLOCK
          </span>
          <h2 className="text-xl font-extrabold text-[#780000] mt-1">
            Emotions Block
          </h2>
          <p className="text-xs text-[#780000]/75 mt-1 max-w-2xl">
            Pick a Hi Six emotion to explore uplifting expression prompts, capture your own positive reflection, or send it directly to someone in your circle.
          </p>
        </div>
        {compact && (
          <Link
            to="/emotions-block"
            className="text-xs font-bold px-3.5 py-2 rounded-[10px] bg-[#F3D4AB] text-[#780000] hover:bg-[#e8c391] transition-colors shrink-0"
          >
            Open Full Emotions Block
          </Link>
        )}
      </div>

      {/* Six Emotion Blocks Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3" role="tablist" aria-label="Hi Six Emotions Block">
        {HI_SIX.map((item) => {
          const isSelected = item.id === activeEmotion.id;
          return (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setSelectedId(item.id);
                setSelectedPrompt("");
              }}
              className={`p-3 rounded-[14px] border text-left transition-all flex flex-col items-center text-center gap-1.5 ${
                isSelected
                  ? "border-2 border-[#780000] bg-[#F3D4AB]/70 shadow-sm"
                  : "border-[#780000]/15 bg-[#FBF2E1]/60 hover:border-[#780000]/40"
              }`}
            >
              <div
                className="w-12 h-12 rounded-full flex items-center justify-center"
                style={{ backgroundColor: item.color + "45" }}
              >
                <EmotionCharacter id={item.id} size={36} />
              </div>
              <span className="text-xs font-bold text-[#780000]">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Active Emotion Principle + Positive Prompts */}
      <div
        className="p-5 rounded-[16px] border border-[#780000]/15 space-y-4"
        style={{ backgroundColor: activeEmotion.color + "22" }}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <EmotionCharacter id={activeEmotion.id} size={44} />
            <div>
              <h3 className="text-base font-extrabold text-[#780000]">{activeEmotion.label}</h3>
              <p className="text-xs text-[#780000]/80">{activeEmotion.principle}</p>
            </div>
          </div>
          <Link
            to={`/stories?emotion=${encodeURIComponent(activeEmotion.id)}`}
            className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-white/80 text-[#780000] border border-[#780000]/15 hover:bg-white transition-colors"
          >
            <BookOpen size={13} />
            Read {activeEmotion.label} stories
          </Link>
        </div>

        <div className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-[#780000]/70">
            Positive Expression Starters (click to use)
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {activeEmotion.prompts.map((promptText) => (
              <button
                key={promptText}
                type="button"
                onClick={() => handleApplyPrompt(promptText)}
                className={`p-3 rounded-[12px] border text-left text-xs leading-relaxed transition-all ${
                  expression === promptText
                    ? "bg-[#780000] text-[#FBF2E1] border-[#780000] font-semibold"
                    : "bg-white/90 text-[#780000] border-[#780000]/15 hover:border-[#780000]/40"
                }`}
              >
                “{promptText}”
              </button>
            ))}
          </div>
        </div>

        {!compact && (
          <form onSubmit={handleSaveExpression} className="space-y-3 pt-2 border-t border-[#780000]/10">
            <label htmlFor="positive-expression-input" className="block text-xs font-bold text-[#780000]">
              Write your positive expression ({activeEmotion.label})
            </label>
            <textarea
              id="positive-expression-input"
              rows={3}
              maxLength={1000}
              disabled={isSaving}
              value={expression}
              onChange={(e) => setExpression(e.target.value)}
              placeholder={`Express ${activeEmotion.label.toLowerCase()} in your own words, or choose a starter above...`}
              className="w-full p-3 bg-white text-[#780000] border border-[#780000]/25 rounded-[12px] text-xs focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/45 resize-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[11px] text-[#780000]/65">
                {expression.length}/1000 characters
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={!expression.trim()}
                  onClick={() => handleUseInHiSix(activeEmotion.id, expression.trim())}
                  className="px-4 py-2 rounded-[10px] border border-[#780000]/30 bg-white text-[#780000] text-xs font-bold hover:bg-[#F3D4AB]/60 disabled:opacity-45 inline-flex items-center gap-1.5 transition-colors"
                >
                  <Send size={13} />
                  Send as Hi Six
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !expression.trim()}
                  className="px-4 py-2 rounded-[10px] bg-[#780000] hover:bg-[#5f0000] text-[#FBF2E1] text-xs font-bold disabled:opacity-45 transition-colors"
                >
                  {isSaving ? "Saving..." : "Save Expression Block"}
                </button>
              </div>
            </div>
          </form>
        )}
      </div>

      {statusMessage && (
        <p role="status" className="p-3 rounded-[12px] bg-[#F3D4AB] text-[#780000] text-xs font-semibold">
          {statusMessage}
        </p>
      )}
      {errorMessage && (
        <p role="alert" className="p-3 rounded-[12px] bg-[#F0D5B2] text-[#780000] text-xs font-semibold">
          {errorMessage}
        </p>
      )}

      {!compact && (
        <div className="space-y-3 pt-2 border-t border-[#780000]/10">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-extrabold text-[#780000]">
              Your Positive Expression Wall ({blocks.length})
            </h3>
          </div>

          {isLoading ? (
            <p role="status" className="text-xs text-[#780000]/65">Loading saved expression blocks...</p>
          ) : blocks.length === 0 ? (
            <div className="p-6 rounded-[14px] bg-[#FBF2E1]/60 border border-[#780000]/10 text-center">
              <p className="text-xs font-semibold text-[#780000]">No positive expressions saved yet.</p>
              <p className="text-[11px] text-[#780000]/65 mt-1">
                Pick a starter above or write a positive note to pin on your personal expression wall.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {blocks.map((block) => {
                const uiType = toUiEmotionType(block.emotionType);
                const def = HI_SIX.find((item) => item.id === uiType) || HI_SIX[0];
                const dateLabel = new Date(block.createdAt).toLocaleString(undefined, {
                  month: "short",
                  day: "numeric",
                  hour: "2-digit",
                  minute: "2-digit"
                });

                return (
                  <div
                    key={block._id}
                    className={`p-4 rounded-[14px] border flex flex-col justify-between gap-3 ${
                      block.isPinned
                        ? "bg-[#F3D4AB]/35 border-[#780000]/35"
                        : "bg-[#FBF2E1]/40 border-[#780000]/15"
                    }`}
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-lg flex items-center justify-center shrink-0"
                            style={{ backgroundColor: def.color + "45" }}
                          >
                            <EmotionCharacter id={uiType} size={20} />
                          </span>
                          <span className="text-xs font-bold text-[#780000]">{def.label}</span>
                          {block.isPinned && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#780000] text-[#FBF2E1]">
                              Pinned
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-[#780000]/60">{dateLabel}</span>
                      </div>
                      <p className="text-xs text-[#780000] leading-relaxed whitespace-pre-wrap break-words">
                        {block.expression}
                      </p>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-[#780000]/10">
                      <button
                        type="button"
                        onClick={() => handleUseInHiSix(uiType, block.expression)}
                        className="text-[11px] font-bold text-[#780000] hover:underline inline-flex items-center gap-1"
                      >
                        <Send size={12} />
                        Send as Hi Six
                      </button>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => handleTogglePin(block._id)}
                          title={block.isPinned ? "Unpin expression" : "Pin expression"}
                          aria-label={block.isPinned ? "Unpin expression" : "Pin expression"}
                          className="p-1.5 rounded-lg text-[#780000]/75 hover:bg-[#F3D4AB]/70 transition-colors"
                        >
                          {block.isPinned ? <PinOff size={14} /> : <Pin size={14} />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(block._id)}
                          title="Delete expression"
                          aria-label="Delete expression"
                          className="p-1.5 rounded-lg text-[#780000]/75 hover:bg-[#F3D4AB]/70 transition-colors"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </section>
  );
}
