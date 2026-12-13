import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, BookOpen, Clock, Search } from "lucide-react";
import EmotionCharacter from "../components/EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";
import { toUiEmotionType } from "../utils/emotionUtils";
import * as storyService from "../services/storyService";

export default function Stories() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialEmotion = searchParams.get("emotion") || "all";
  const selectedPrinciple = initialEmotion === "all" || HI_SIX.some((item) => item.id === initialEmotion)
    ? initialEmotion
    : "all";

  const [searchInput, setSearchInput] = useState("");
  const [stories, setStories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  useEffect(() => {
    let mounted = true;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      setLoadError("");
      try {
        const data = await storyService.getStories({
          emotionType: selectedPrinciple,
          search: searchInput
        });
        if (mounted && data?.stories) {
          setStories(data.stories);
        }
      } catch (err) {
        if (mounted) {
          setLoadError(err.message || "Unable to load curated stories.");
        }
      } finally {
        if (mounted) {
          setIsLoading(false);
        }
      }
    }, 150);

    return () => {
      mounted = false;
      clearTimeout(timer);
    };
  }, [selectedPrinciple, searchInput]);

  const selectPrinciple = (emotionId) => {
    if (emotionId === "all") {
      setSearchParams({});
    } else {
      setSearchParams({ emotion: emotionId });
    }
  };

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="p-6 bg-[#F3D4AB] rounded-[20px] border border-[#780000]/15 flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
            HI SIX CURATED LIBRARY
          </span>
          <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
            Curated Stories
          </h1>
          <p className="text-sm text-[#780000]/80 mt-1 max-w-2xl">
            Browse thoughtful stories grounded in the six Hi Six principles: Love, Gratitude, Apology, Appreciation, Mindfulness, and Thank you.
          </p>
        </div>
        <div className="hidden sm:flex items-center -space-x-3">
          <EmotionCharacter id="mindfulness" size={62} />
          <EmotionCharacter id="gratitude" size={62} />
          <EmotionCharacter id="love" size={62} />
        </div>
      </div>

      {/* Filter Bar */}
      <div className="p-5 bg-white rounded-[20px] border border-[#780000]/15 space-y-4">
        <div className="relative max-w-md">
          <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#780000]/55" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search curated stories by keyword..."
            aria-label="Search curated stories"
            className="w-full pl-9 pr-4 py-2.5 bg-[#FBF2E1] text-[#780000] border border-[#780000]/20 rounded-[12px] text-xs font-medium focus:outline-none focus:ring-2 focus:ring-[#780000] placeholder:text-[#780000]/45"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter stories by Hi Six principle">
          <button
            type="button"
            onClick={() => selectPrinciple("all")}
            className={`px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
              selectedPrinciple === "all"
                ? "bg-[#780000] text-[#FBF2E1] border-[#780000]"
                : "bg-[#FBF2E1]/70 text-[#780000] border-[#780000]/15 hover:border-[#780000]/40"
            }`}
          >
            All Principles
          </button>
          {HI_SIX.map((item) => {
            const active = selectedPrinciple === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectPrinciple(item.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-bold border transition-colors ${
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

      {/* Story Grid */}
      {isLoading ? (
        <p role="status" className="text-sm text-[#780000]/75">Loading curated stories...</p>
      ) : loadError ? (
        <p role="alert" className="p-4 rounded-[14px] bg-[#F0D5B2] text-sm text-[#780000] font-semibold">
          {loadError}
        </p>
      ) : stories.length === 0 ? (
        <div className="p-10 bg-white rounded-[20px] border border-[#780000]/15 text-center space-y-2">
          <p className="text-base font-bold text-[#780000]">No curated stories found.</p>
          <p className="text-xs text-[#780000]/70">
            Try clearing your search or choosing another Hi Six principle.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {stories.map((story) => {
            const uiType = toUiEmotionType(story.emotionType);
            const def = HI_SIX.find((item) => item.id === uiType) || HI_SIX[0];

            return (
              <article
                key={story._id}
                className="p-6 bg-white rounded-[20px] border border-[#780000]/15 flex flex-col justify-between gap-5 hover:border-[#780000]/40 transition-colors"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold text-[#780000]"
                      style={{ backgroundColor: def.color + "45" }}
                    >
                      <EmotionCharacter id={uiType} size={16} />
                      {def.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#780000]/65">
                      <Clock size={12} />
                      {story.readTimeMinutes} min read
                    </span>
                  </div>

                  <h2 className="text-lg font-extrabold text-[#780000] leading-snug">
                    <Link to={`/stories/${story._id}`} className="hover:underline">
                      {story.title}
                    </Link>
                  </h2>

                  <p className="text-xs text-[#780000]/80 leading-relaxed">
                    {story.excerpt}
                  </p>
                </div>

                <div className="pt-3 border-t border-[#780000]/10 flex items-center justify-between gap-2">
                  <span className="text-[11px] font-semibold text-[#780000]/65 inline-flex items-center gap-1">
                    <BookOpen size={12} />
                    Curated · {story.authorName}
                  </span>
                  <Link
                    to={`/stories/${story._id}`}
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#780000] hover:underline"
                  >
                    Read story
                    <ArrowRight size={13} />
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
