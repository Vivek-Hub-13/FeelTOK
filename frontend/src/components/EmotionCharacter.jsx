import React from "react";

export const HI_SIX = [
  { id: "love", label: "Love", color: "#F29AB7", message: "I'm thinking of you." },
  { id: "gratitude", label: "Gratitude", color: "#B5A0D5", message: "I'm grateful for you." },
  { id: "apology", label: "Apology", color: "#8FBCE5", message: "I'm sorry." },
  { id: "appreciation", label: "Appreciation", color: "#F2B77C", message: "You make a difference." },
  { id: "mindfulness", label: "Mindfulness", color: "#A5C9A5", message: "Take a moment for yourself." },
  { id: "thank-you", label: "Thank you", color: "#F4D36D", message: "Thank you for being there." },
];

export default function EmotionCharacter({ id, size = 90, inverted = false, decorative = true }) {
  const e = HI_SIX.find(x => x.id === id);
  if (!e) return null;
  const i = HI_SIX.indexOf(e);
  const fill = inverted ? "#FBF2E1" : e.color;
  const ink = inverted ? "#780000" : "#302122";
  const face = { fill: "none", stroke: ink, strokeWidth: 5, strokeLinecap: "round", strokeLinejoin: "round" };
  const petals = [0, 60, 120, 180, 240, 300];
  const rays = [0, 45, 90, 135, 180, 225, 270, 315];

  return (
    <svg
      viewBox="0 0 120 120"
      width={size}
      height={size}
      role={decorative ? undefined : "img"}
      aria-hidden={decorative || undefined}
      aria-label={decorative ? undefined : e.label}
    >
      {i === 0 && (
        <path fill={fill} d="M60 110 C38 94 5 69 5 38 C5 6 43 0 60 28 C78 0 115 6 115 38 C115 69 82 95 60 110Z" />
      )}
      {i === 1 && (
        <>
          {petals.map(a => (
            <ellipse key={a} cx="60" cy="31" rx="27" ry="28" fill={fill} transform={`rotate(${a} 60 60)`} />
          ))}
          <circle cx="60" cy="60" r="33" fill={fill} />
        </>
      )}
      {i === 2 && (
        <path fill={fill} d="M6 57 C6 22 27 5 60 5 C93 5 114 22 114 57 V88 Q114 113 90 113 H30 Q6 113 6 88Z" />
      )}
      {i === 3 && (
        <path
          fill={fill}
          d="M60 6 Q67 4 77 27 L87 29 Q116 24 115 47 L98 68 Q115 102 93 107 L60 96 L27 107 Q5 102 22 68 L5 47 Q4 24 33 29 L43 27 Q53 4 60 6Z"
        />
      )}
      {i === 4 && (
        <path
          fill={fill}
          d="M60 113 C23 113 3 89 3 57 Q3 32 25 43 Q23 11 45 18 Q60 -6 75 18 Q97 11 95 43 Q117 32 117 57 C117 89 97 113 60 113Z"
        />
      )}
      {i === 5 && (
        <>
          {rays.map(a => (
            <rect key={a} x="45" y="2" width="30" height="50" rx="15" fill={fill} transform={`rotate(${a} 60 60)`} />
          ))}
          <circle cx="60" cy="60" r="47" fill={fill} />
        </>
      )}

      {i === 3 ? (
        <>
          <circle cx="39" cy="52" r="5" fill={ink} />
          <circle cx="81" cy="52" r="5" fill={ink} />
        </>
      ) : (
        <path
          {...face}
          d={
            i === 5
              ? "M29 51 Q38 38 47 51 M73 51 Q82 38 91 51"
              : i === 4
              ? "M28 58 Q38 72 48 58 M72 58 Q82 72 92 58"
              : i === 2
              ? "M30 52 Q39 65 48 52 M72 52 Q81 65 90 52"
              : "M31 48 Q39 61 47 48 M73 48 Q81 61 89 48"
          }
        />
      )}

      <path
        {...face}
        d={
          i === 2
            ? "M48 81 Q60 69 72 81"
            : i === 4
            ? "M48 82 Q60 90 72 82"
            : i === 1
            ? "M42 72 Q60 83 78 72"
            : "M37 68 Q60 92 83 68"
        }
      />
      {i === 2 && (
        <path d="M38 64 Q27 78 38 85 Q49 78 38 64" fill={inverted ? e.color : "#FBF2E1"} />
      )}
      {i === 4 && <circle cx="60" cy="28" r="3.5" fill={ink} />}
    </svg>
  );
}
