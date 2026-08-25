import { useEffect, useRef, useState } from "react";
import { phaseAt, useNow, type BreathPattern } from "../lib/breath";
import { useReducedMotion } from "../lib/breath";

export function BreathOrb({ size = 220, label }: { size?: number; label?: string }) {
  const reduced = useReducedMotion();
  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <div className="breath-halo absolute inset-0" aria-hidden />
      <div className="breath-halo absolute inset-4" aria-hidden />
      <div
        className={`breath-orb ${reduced ? "" : ""}`}
        style={reduced ? { animation: "none", transform: "scale(0.95)" } : undefined}
      />
      {label && (
        <p aria-live="polite" className="absolute text-center text-sm tracking-wide text-mist/90">
          {label}
        </p>
      )}
    </div>
  );
}

export function BreathPacer({ pattern }: { pattern: BreathPattern }) {
  const now = useNow(100);
  const [start] = useState(() => performance.now());
  const reduced = useReducedMotion();
  const elapsed = (now - start) / 1000;
  const phase = phaseAt(pattern, elapsed);
  const scale = reduced ? 1 : phase.label.startsWith("In") || phase.index === 0 ? 0.8 + phase.progress * 0.3 : 1.1 - phase.progress * 0.3;
  return (
    <div className="flex flex-col items-center gap-6">
      <div className="relative flex h-56 w-56 items-center justify-center">
        <div
          className="absolute inset-0 rounded-full bg-sea/20"
          style={{ transform: `scale(${scale.toFixed(3)})`, transition: "transform 120ms linear" }}
          aria-hidden
        />
        <div className="relative rounded-full border border-mist/25 px-5 py-2 text-sm text-mist">{phase.label}</div>
      </div>
      <p className="max-w-xs text-center text-sm text-mist/60">{pattern.description}</p>
      {pattern.id === "wimhof" && (
        <p className="text-center text-xs text-ember">Safety: sit or lie down. Never do breath holds near water or while driving.</p>
      )}
    </div>
  );
}

export function Odometer({ value, className = "" }: { value: number; className?: string }) {
  const digits = String(Math.max(0, Math.floor(value))).split("");
  return (
    <span className={`inline-flex items-baseline tabular-nums ${className}`} role="status" aria-label={`${value} meditating now`}>
      {digits.map((d, i) => (
        <Digit key={digits.length - i} digit={Number(d)} />
      ))}
    </span>
  );
}

function Digit({ digit }: { digit: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(digit);
  useEffect(() => {
    if (ref.current && shown !== digit) {
      ref.current.style.transition = "transform 180ms ease, opacity 120ms ease";
      ref.current.style.transform = "translateY(-40%)";
      ref.current.style.opacity = "0.2";
      const id = setTimeout(() => {
        setShown(digit);
        if (ref.current) {
          ref.current.style.transform = "translateY(40%)";
          requestAnimationFrame(() => {
            if (ref.current) {
              ref.current.style.transform = "translateY(0)";
              ref.current.style.opacity = "1";
            }
          });
        }
      }, 130);
      return () => clearTimeout(id);
    }
  }, [digit, shown]);
  return (
    <span className="inline-block w-[0.62em] overflow-hidden text-center">
      <span ref={ref} className="inline-block">
        {shown}
      </span>
    </span>
  );
}

export function HeatmapCalendar({ days }: { days: { day: number; minutes: number }[] }) {
  const map = new Map(days.map((d) => [d.day, d.minutes]));
  const cells: { day: number; minutes: number }[] = [];
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  for (let i = 118; i >= 0; i--) {
    const d = today.getTime() - i * 86400000;
    cells.push({ day: d, minutes: map.get(d) ?? 0 });
  }
  return (
    <div className="overflow-x-auto">
      <div className="grid w-max grid-flow-col grid-rows-7 gap-1" role="img" aria-label="Practice consistency heatmap of the last 17 weeks">
        {cells.map((c) => (
          <div
            key={c.day}
            title={`${new Date(c.day).toLocaleDateString()} — ${c.minutes} min`}
            className={`h-3.5 w-3.5 rounded-sm ${
              c.minutes === 0 ? "bg-veil" : c.minutes < 10 ? "bg-sea/30" : c.minutes < 20 ? "bg-sea/60" : c.minutes < 40 ? "bg-sea/80" : "bg-sea"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
