import EmotionCharacter from "./EmotionCharacter";
import { HI_SIX } from "../utils/emotionConstants";

export default function AuthLayout({ children }) {
  return (
    <div className="min-h-screen w-full flex bg-[#FBF2E1] overflow-x-hidden">
      {/* Left Art Panel: ~43-45% width, Gochujang Red #780000 */}
      <div className="hidden lg:flex lg:w-[44%] min-h-screen bg-[#780000] text-[#FBF2E1] flex-col justify-between p-12 relative overflow-hidden select-none">
        {/* Subtle decorative concentric rings */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-15">
          <div className="w-[380px] h-[380px] rounded-full border border-[#F3D4AB]"></div>
          <div className="absolute w-[540px] h-[540px] rounded-full border border-[#F3D4AB]"></div>
          <div className="absolute w-[700px] h-[700px] rounded-full border border-[#F3D4AB]"></div>
        </div>

        {/* Top Wordmark */}
        <div className="relative z-10 flex items-center gap-2">
          <span className="text-2xl font-bold tracking-tight">
            <span className="text-[#F29AB7]">♥</span> feelTok.
          </span>
        </div>

        {/* Center Hi Six Character Cluster */}
        <div className="relative z-10 my-auto py-8 flex flex-col items-center">
          <div className="relative w-[340px] h-[280px]">
            {/* Love */}
            <div className="absolute left-[30px] top-[10px] transform -rotate-6 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="love" size={96} />
            </div>
            {/* Gratitude */}
            <div className="absolute right-[35px] top-[0px] transform rotate-12 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="gratitude" size={92} />
            </div>
            {/* Apology */}
            <div className="absolute left-[10px] bottom-[30px] transform rotate-6 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="apology" size={88} />
            </div>
            {/* Appreciation */}
            <div className="absolute left-[125px] top-[75px] transform -rotate-3 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="appreciation" size={100} />
            </div>
            {/* Mindfulness */}
            <div className="absolute right-[15px] bottom-[40px] transform -rotate-12 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="mindfulness" size={90} />
            </div>
            {/* Thank you */}
            <div className="absolute left-[130px] bottom-[0px] transform rotate-6 transition-transform hover:scale-105 duration-300">
              <EmotionCharacter id="thank-you" size={92} />
            </div>
          </div>

          <div className="text-center mt-6">
            <h2 className="text-3xl font-extrabold text-[#FBF2E1] leading-tight">
              Small feelings.
              <br />
              Big connections.
            </h2>
            <p className="text-sm text-[#F3D4AB] mt-2 max-w-xs mx-auto">
              Make someone's day a little brighter through intentional emotional gestures.
            </p>
          </div>
        </div>

        {/* Footer with 6 color segments */}
        <div className="relative z-10">
          <div className="flex gap-2 mb-4 justify-center">
            {HI_SIX.map((item) => (
              <div
                key={item.id}
                className="w-9 h-1 rounded-full opacity-90"
                style={{ backgroundColor: item.color }}
              ></div>
            ))}
          </div>
          <p className="text-[11px] font-bold tracking-[0.25em] text-center text-[#F3D4AB] uppercase">
            Feel · Connect · Belong
          </p>
        </div>
      </div>

      {/* Right Form Panel: ~55-57% width, Ivory background #FBF2E1 */}
      <div className="flex-1 min-h-screen flex items-center justify-center p-6 sm:p-12 md:p-16">
        <div className="w-full max-w-[440px]">{children}</div>
      </div>
    </div>
  );
}
