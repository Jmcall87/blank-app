const REGIONS = [
  { id: "head", label: "Head and face" },
  { id: "shoulders", label: "Shoulders and jaw" },
  { id: "chest", label: "Chest and breath" },
  { id: "belly", label: "Belly" },
  { id: "legs", label: "Legs" },
  { id: "feet", label: "Feet" },
];

export function BodyOutline({ activeIndex }: { activeIndex: number }) {
  return (
    <svg viewBox="0 0 120 220" className="h-72 w-auto" role="img" aria-label="Body scan illustration">
      <defs>
        <radialGradient id="glow">
          <stop offset="0%" stopColor="#6FD8C7" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#6FD8C7" stopOpacity="0.15" />
        </radialGradient>
      </defs>
      {REGIONS.map((r, i) => (
        <g key={r.id} fill={i === activeIndex ? "url(#glow)" : "#1B2044"} stroke="#E7E9F5" strokeOpacity={0.25} style={{ transition: "fill 600ms ease" }}>
          {shapes[r.id]}
        </g>
      ))}
    </svg>
  );
}

export function regionCount(): number {
  return REGIONS.length;
}

export function regionLabel(i: number): string {
  return REGIONS[i]?.label ?? "";
}

const shapes: Record<string, React.ReactElement> = {
  head: <circle cx="60" cy="26" r="16" />,
  shoulders: (
    <>
      <path d="M38 52 Q60 44 82 52 L78 66 Q60 58 42 66 Z" />
      <path d="M30 54 Q22 70 24 92 L32 94 Q34 74 40 62 Z" />
      <path d="M90 54 Q98 70 96 92 L88 94 Q86 74 80 62 Z" />
    </>
  ),
  chest: <path d="M42 68 L78 68 L76 104 L44 104 Z" />,
  belly: <path d="M45 106 L75 106 L73 136 Q60 142 47 136 Z" />,
  legs: (
    <>
      <path d="M48 138 L57 140 L56 196 L46 196 Z" />
      <path d="M63 140 L72 138 L74 196 L64 196 Z" />
    </>
  ),
  feet: (
    <>
      <ellipse cx="50" cy="203" rx="7" ry="6" />
      <ellipse cx="69" cy="203" rx="7" ry="6" />
    </>
  ),
};
