import { useSearchParams } from "react-router-dom";
import EmotionsBlock from "../components/EmotionsBlock";

export default function EmotionsBlockPage() {
  const [searchParams] = useSearchParams();
  const initialEmotion = searchParams.get("emotion") || "love";

  return (
    <div className="space-y-8">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-[#780000]/70">
          MINDFUL EXPRESSION
        </span>
        <h1 className="text-3xl font-extrabold text-[#780000] tracking-tight mt-1">
          Emotions Block
        </h1>
        <p className="text-sm text-[#780000]/80 mt-1">
          Build, save, and share positive emotional expressions rooted in the Hi Six principles.
        </p>
      </div>

      <EmotionsBlock initialEmotion={initialEmotion} />
    </div>
  );
}
