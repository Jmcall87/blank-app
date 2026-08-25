import { useEffect, useState } from "react";

export interface BreathPattern {
  id: string;
  name: string;
  description: string;
  phases: number[];
  labels: [string, string?, string?, string?];
}

export const BREATH_PATTERNS: BreathPattern[] = [
  { id: "natural", name: "Natural breath", description: "A gentle 4s in / 6s out — the Presence cadence.", phases: [4, 6], labels: ["Breathe in", "Breathe out"] },
  { id: "box", name: "Box breathing", description: "4-4-4-4. Steadies the nervous system before focus work.", phases: [4, 4, 4, 4], labels: ["In", "Hold", "Out", "Hold"] },
  { id: "478", name: "4-7-8 relaxing", description: "Long exhales that prepare the body for sleep.", phases: [4, 7, 8], labels: ["In", "Hold", "Out"] },
  { id: "coherent", name: "Coherent breathing", description: "5.5s in, 5.5s out — heart-rate harmony.", phases: [5.5, 5.5], labels: ["In", "Out"] },
  { id: "wimhof", name: "Wim Hof-style round", description: "30 deep breaths, then a long hold. Energizing — never use near water or while driving.", phases: [1.2, 0.8, 20], labels: ["Deep in", "Release", "Hold out"] },
];

export function patternDuration(p: BreathPattern): number {
  return p.phases.reduce((a, b) => a + b, 0);
}

export function phaseAt(p: BreathPattern, elapsedSec: number): { index: number; label: string; progress: number } {
  const total = patternDuration(p);
  let t = elapsedSec % total;
  for (let i = 0; i < p.phases.length; i++) {
    if (t < p.phases[i]) return { index: i, label: p.labels[i] ?? "Rest", progress: t / p.phases[i] };
    t -= p.phases[i];
  }
  return { index: 0, label: p.labels[0], progress: 0 };
}

export function useNow(intervalMs = 250): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function useReducedMotion(): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const fn = () => setReduced(mq.matches);
    mq.addEventListener("change", fn);
    return () => mq.removeEventListener("change", fn);
  }, []);
  return reduced;
}
