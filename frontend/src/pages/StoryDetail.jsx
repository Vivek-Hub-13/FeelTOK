import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft, BookOpen, Clock, Send, Sparkles } from "lucide-react";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { toUiEmotionType } from "../utils/emotionUtils";
import * as storyService from "../services/storyService";

export default function StoryDetail() {
  const { id } = useParams();
  const [story, setStory] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;
    const fetchStory = async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const data = await storyService.getStoryById(id);
        if (mounted && data?.story) {
          setStory(data.story);
        }
      } catch (err) {
        if (mounted) {
          setLoadError(err.message || "Unable to open this curated story.");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    };

    fetchStory();
    return () => {
      mounted = false;
    };
  }, [id]);

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Link to="/stories" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780000] hover:underline">
          <ArrowLeft size={14} />
          Back to Curated Stories
        </Link>
        <p role="status" className="text-sm text-[#780000]/75">Loading curated story...</p>
      </div>
    );
  }

  if (loadError || !story) {
    return (
      <div className="space-y-4">
        <Link to="/stories" className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780000] hover:underline">
          <ArrowLeft size={14} />
          Back to Curated Stories
        </Link>
        <div role="alert" className="p-6 bg-white rounded-[20px] border border-[#780000]/15 text-sm text-[#780000] font-semibold">
          {loadError || "Curated story not found."}
        </div>
      </div>
    );
  }

  const uiType = toUiEmotionType(story.emotionType);
  const def = HI_SIX.find((item) => item.id === uiType) || HI_SIX[0];
  const paragraphs = (story.content || "").split(/\n\s*\n/).filter(Boolean);
  const publishedDate = new Date(story.createdAt).toLocaleDateString(undefined, {
    year: "numeric",
    month: "long",
    day: "numeric"
  });

  return (
    <div className="max-w-3xl space-y-6">
      <Link
        to="/stories"
        className="inline-flex items-center gap-1.5 text-xs font-bold text-[#780000] hover:underline"
      >
        <ArrowLeft size={14} />
        Back to Curated Stories
      </Link>

      <article className="bg-white rounded-[24px] border border-[#780000]/15 overflow-hidden">
        {/* Principle Banner */}
        <div
          className="p-8 border-b border-[#780000]/10 space-y-4"
          style={{ backgroundColor: def.color + "30" }}
        >
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/85 border border-[#780000]/15 text-xs font-extrabold text-[#780000]">
              <EmotionCharacter id={uiType} size={18} />
              {def.label} Principle
            </span>
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#780000]/75">
              <Clock size={13} />
              {story.readTimeMinutes} min read
            </span>
          </div>

          <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight leading-tight">
            {story.title}
          </h1>

          <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#780000]/75">
            <span className="inline-flex items-center gap-1.5">
              <BookOpen size={13} />
              Curated by {story.authorName}
            </span>
            <time dateTime={story.createdAt}>{publishedDate}</time>
          </div>
        </div>

        {/* Complete Story Content */}
        <div className="p-8 space-y-5">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className="text-sm sm:text-base text-[#780000]/90 leading-relaxed whitespace-pre-line"
            >
              {paragraph}
            </p>
          ))}
        </div>

        {/* Positive Action Footer */}
        <div className="p-6 bg-[#FBF2E1] border-t border-[#780000]/10 flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-xs font-extrabold text-[#780000]">
              Put {def.label} into practice
            </p>
            <p className="text-[11px] text-[#780000]/75 mt-0.5">
              {def.principle}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Link
              to={`/emotions-block?emotion=${encodeURIComponent(uiType)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] border border-[#780000]/25 bg-white text-[#780000] text-xs font-bold hover:bg-[#F3D4AB]/60 transition-colors"
            >
              <Sparkles size={13} />
              Open Emotions Block
            </Link>
            <Link
              to={`/dashboard?emotion=${encodeURIComponent(uiType)}`}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[10px] bg-[#780000] text-[#FBF2E1] text-xs font-bold hover:bg-[#5f0000] transition-colors"
            >
              <Send size={13} />
              Send {def.label}
            </Link>
          </div>
        </div>
      </article>
    </div>
  );
}
