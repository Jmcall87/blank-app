import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { BREATH_PATTERNS, phaseAt, useNow, type BreathPattern } from "../lib/breath";
import * as audio from "../lib/audio/engine";
import { speakScript } from "../lib/speech";
import { queueSession } from "../lib/offline";
import { useAuth } from "../hooks/useAuth";
import { useGeolocation } from "../hooks/useGeolocation";
import { usePresence } from "../hooks/usePresence";
import { BodyOutline, regionCount, regionLabel } from "../components/BodyOutline";
import { BreathOrb } from "../components/Breath";

export interface SessionSetup {
  mode: "timer" | "pattern" | "guided" | "sleep" | "focus" | "mantra";
  minutes: number;
  soundId?: string;
  patternId?: string;
  guidedId?: string;
  guidedTitle?: string;
  scriptText?: string;
  mantra?: string;
}

interface SoundRow {
  id: string;
  title: string;
  category: string;
  synthParams: any;
  source: string;
}
interface GuidedRow {
  id: string;
  title: string;
  durationSec: number;
  scriptText: string | null;
  category: string;
}

const MODES: { id: SessionSetup["mode"]; label: string; blurb: string }[] = [
  { id: "timer", label: "Silent sit", blurb: "A simple timed sit with optional bells and ambience." },
  { id: "pattern", label: "Breath pattern", blurb: "Box, 4-7-8, coherent — guided pacing." },
  { id: "guided", label: "Guided", blurb: "Narrated practices with voice selection." },
  { id: "sleep", label: "Sleep", blurb: "Fades to black; sound chains into night ambience." },
  { id: "focus", label: "Focus reset", blurb: "5–15 minutes to bookend work blocks." },
  { id: "mantra", label: "Mantra", blurb: "Your phrase repeated softly over ambience." },
];

export default function SessionPage() {
  const [params] = useSearchParams();
  const [sounds, setSounds] = useState<SoundRow[]>([]);
  const [guided, setGuided] = useState<GuidedRow[]>([]);
  const [setup, setSetup] = useState<SessionSetup>(() => ({
    mode: (["timer", "pattern", "guided", "sleep", "focus", "mantra"].find((m) => m === params.get("mode")) as SessionSetup["mode"]) ?? "timer",
    minutes: Math.max(1, Math.min(120, Number(params.get("minutes"))) || 10),
    guidedId: params.get("guidedId") ?? undefined,
    patternId: params.get("pattern") ?? undefined,
    soundId: params.get("sound") ?? undefined,
  }));
  const [running, setRunning] = useState<SessionSetup | null>(null);

  useEffect(() => {
    void api.get("/sounds").then((d) => setSounds(d.sounds)).catch(() => {});
    void api
      .get("/guided")
      .then((d) => {
        setGuided(d.guided);
        const id = params.get("guidedId");
        if (id) {
          const g = d.guided.find((x: GuidedRow) => x.id === id);
          if (g) setSetup((s) => ({ ...s, guidedTitle: g.title, scriptText: g.scriptText ?? "" }));
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (running) return <RunningSession setup={running} sounds={sounds} onEnd={() => setRunning(null)} />;
  return (
    <SetupView
      setup={setup}
      setSetup={setSetup}
      sounds={sounds}
      guided={guided}
      onStart={() => setRunning(setup)}
    />
  );
}

function SetupView({
  setup,
  setSetup,
  sounds,
  guided,
  onStart,
}: {
  setup: SessionSetup;
  setSetup: (s: SessionSetup) => void;
  sounds: SoundRow[];
  guided: GuidedRow[];
  onStart: () => void;
}) {
  return (
    <div className="rise-in space-y-6">
      <h1 className="font-display text-2xl">Begin a session</h1>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {MODES.map((m) => (
          <button
            key={m.id}
            onClick={() => setSetup({ ...setup, mode: m.id })}
            className={`rounded-xl border p-3 text-left transition-colors ${
              setup.mode === m.id ? "border-sea bg-sea/10" : "border-mist/15 bg-veil/60 hover:border-mist/30"
            }`}
          >
            <div className="font-medium">{m.label}</div>
            <p className="mt-1 text-xs leading-snug text-mist/55">{m.blurb}</p>
          </button>
        ))}
      </div>

      <div className="space-y-2">
        <label htmlFor="minutes" className="text-sm text-mist/70">
          Duration — <span className="tabular-nums text-mist">{setup.minutes} min</span>
        </label>
        <input
          id="minutes"
          type="range"
          min={1}
          max={120}
          value={setup.minutes}
          onChange={(e) => setSetup({ ...setup, minutes: Number(e.target.value) })}
          className="w-full"
        />
        <div className="flex gap-2">
          {[5, 10, 15, 20, 30].map((m) => (
            <button
              key={m}
              onClick={() => setSetup({ ...setup, minutes: m })}
              className={`rounded-full border px-3 py-1 text-xs ${setup.minutes === m ? "border-sea text-sea" : "border-mist/20 text-mist/60"}`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {(setup.mode === "timer" || setup.mode === "sleep" || setup.mode === "focus") && (
        <SoundPicker sounds={sounds} value={setup.soundId} onChange={(id) => setSetup({ ...setup, soundId: id })} />
      )}

      {setup.mode === "pattern" && (
        <PatternPicker value={setup.patternId ?? "natural"} onChange={(id) => setSetup({ ...setup, patternId: id })} />
      )}

      {setup.mode === "guided" && (
        <div className="space-y-2">
          <span className="text-sm text-mist/70">Choose a practice</span>
          {guided.length === 0 && <p className="text-sm text-mist/50">No guided practices yet.</p>}
          <ul className="space-y-2">
            {guided.map((g) => (
              <li key={g.id}>
                <button
                  onClick={() => setSetup({ ...setup, guidedId: g.id, guidedTitle: g.title, scriptText: g.scriptText ?? "", minutes: Math.max(1, Math.round(g.durationSec / 60)) })}
                  className={`w-full rounded-xl border p-3 text-left ${setup.guidedId === g.id ? "border-sea bg-sea/10" : "border-mist/15 hover:border-mist/30"}`}
                >
                  <div className="flex justify-between font-medium">
                    {g.title}
                    <span className="text-xs text-mist/50">{Math.round(g.durationSec / 60)} min</span>
                  </div>
                  <span className="text-xs capitalize text-mist/50">{g.category}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {setup.mode === "mantra" && <MantraPicker value={setup.mantra ?? ""} onChange={(m) => setSetup({ ...setup, mantra: m })} />}

      <button
        onClick={onStart}
        className="w-full rounded-xl bg-dawn py-3.5 font-medium text-dusk transition-transform active:scale-[0.99]"
      >
        Begin
      </button>
    </div>
  );
}

function SoundPicker({ sounds, value, onChange }: { sounds: SoundRow[]; value?: string; onChange: (v?: string) => void }) {
  const categories = [...new Set(sounds.map((s) => s.category))];
  return (
    <div className="space-y-2">
      <span className="text-sm text-mist/70">Background sound (optional)</span>
      <div className="flex flex-wrap gap-2">
        <Chip selected={!value} onClick={() => onChange(undefined)}>None</Chip>
        {categories.map((cat) => (
          <div key={cat} className="contents">
            {sounds.filter((s) => s.category === cat).map((s) => (
              <Chip key={s.id} selected={value === s.id} onClick={() => onChange(s.id)}>
                {s.title}
              </Chip>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

function Chip({ children, selected, onClick }: { children: React.ReactNode; selected: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-pressed={selected}
      className={`rounded-full border px-3.5 py-1.5 text-sm transition-colors ${
        selected ? "border-sea bg-sea/15 text-sea" : "border-mist/20 text-mist/65 hover:border-mist/40"
      }`}
    >
      {children}
    </button>
  );
}

function PatternPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <div className="space-y-2">
      {BREATH_PATTERNS.map((p) => (
        <button
          key={p.id}
          onClick={() => onChange(p.id)}
          className={`w-full rounded-xl border p-3 text-left ${value === p.id ? "border-sea bg-sea/10" : "border-mist/15 hover:border-mist/30"}`}
        >
          <div className="flex justify-between">
            <span className="font-medium">{p.name}</span>
            <span className="text-xs text-mist/50">{p.phases.join("-")}</span>
          </div>
          <p className="mt-0.5 text-xs text-mist/55">{p.description}</p>
        </button>
      ))}
    </div>
  );
}

function MantraPicker({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [options, setOptions] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const suggest = async () => {
    setLoading(true);
    try {
      const d = await api.post<{ options: string[] }>("/ai/mantra", { intention: value || "peace" });
      setOptions(d.options);
    } catch {
      setOptions([]);
    } finally {
      setLoading(false);
    }
  };
  return (
    <div className="space-y-3">
      <input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder="Write a phrase to carry…"
        className="w-full rounded-xl border border-mist/20 bg-veil/60 p-3 outline-none placeholder:text-mist/35 focus:border-sea"
      />
      <button onClick={suggest} className="text-sm text-sea underline-offset-4 hover:underline">
        {loading ? "Listening…" : "Suggest mantras (AI)"}
      </button>
      {options.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {options.map((o) => (
            <Chip key={o} selected={false} onClick={() => onChange(o)}>{o}</Chip>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------------- Running session ----------------

function RunningSession({ setup, sounds, onEnd }: { setup: SessionSetup; sounds: SoundRow[]; onEnd: () => void }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const now = useNow(500);
  const [startedAt] = useState(() => Date.now());
  const totalMs = setup.minutes * 60000;
  const remainingMs = Math.max(0, startedAt + totalMs - now);
  const elapsedMs = Math.min(totalMs, now - startedAt);
  const done = remainingMs === 0;
  const [ended, setEnded] = useState(false);
  const [mood, setMood] = useState<number | null>(null);
  const [saved, setSaved] = useState(false);
  const stopSpeechRef = useRef<() => void>(() => {});
  const coords = useGeolocation(!!user?.showOnMap && !user?.ghostMode);
  const presence = usePresence(true);

  const pattern = useMemo(() => BREATH_PATTERNS.find((p) => p.id === (setup.patternId ?? "natural"))!, [setup.patternId]);
  const isBodyScan = setup.mode === "guided" && /body|calm/i.test(setup.guidedTitle ?? "");

  useEffect(() => {
    presence.send({
      type: "start",
      sessionType: setup.mode === "pattern" ? "breathing" : setup.mode,
      coords,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!coords) return;
    presence.send({ type: "heartbeat", coords });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [Math.floor(elapsedMs / 30000)]);

  useEffect(() => {
    if (done) endSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [done]);

  useEffect(() => {
    const sound = sounds.find((s) => s.id === setup.soundId);
    if (sound?.synthParams) {
      if (sound.synthParams.kind === "bell" || sound.synthParams.kind === "bowl" || sound.synthParams.kind === "gong") {
        audio.strike(sound.synthParams);
        audio.scheduleIntervalBell(setup.mode === "sleep" ? 0 : 0, sound.synthParams);
      } else {
        audio.startSound(sound.id, sound.synthParams);
      }
    }
    if (setup.mode === "guided" && setup.scriptText) {
      stopSpeechRef.current = speakScript(setup.scriptText, {
        onDone: () => {},
        onError: () => {},
      });
    }
    if (setup.mode === "mantra" && setup.mantra) {
      let alive = true;
      const speakLoop = () => {
        if (!alive) return;
        stopSpeechRef.current = speakScript(`${setup.mantra}.`, { rate: 0.72 });
        setTimeout(speakLoop, 15000);
      };
      speakLoop();
    }
    return () => {
      stopSpeechRef.current();
      audio.stopAllSounds();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function endSession(auto = true) {
    if (ended) return;
    setEnded(true);
    presence.send({ type: "end" });
    stopSpeechRef.current();
    if (auto && setup.mode === "sleep") {
      audio.fadeOutAll(6);
      window.setTimeout(() => audio.startSound("night_chain", { kind: "crickets", intensity: 0.3 }), 7000);
      window.setTimeout(() => audio.stopLoop("night_chain"), 20 * 60000);
      return;
    }
    audio.stopAllSounds();
    if (!auto) return;
  }

  async function saveSession() {
    const payload = {
      startedAt,
      durationSec: Math.round(Math.min(elapsedMs, totalMs) / 1000),
      sessionType: setup.mode === "mantra" ? "mantra" : setup.mode === "guided" ? "guided" : setup.mode === "sleep" ? "sleep" : setup.mode === "focus" ? "focus" : setup.mode === "pattern" ? "breathing" : "silent",
      soundId: setup.soundId,
      guidedId: setup.guidedId,
      mood: mood ?? undefined,
    };
    try {
      await api.post("/sessions", { ...payload, coords });
    } catch {
      await queueSession(payload).catch(() => {});
    }
    setSaved(true);
  }

  if (saved) {
    return (
      <div className="rise-in flex h-full flex-col items-center justify-center gap-6 text-center">
        <BreathOrb size={140} />
        <div>
          <p className="font-display text-xl">The sit is complete.</p>
          <p className="mt-1 text-sm text-mist/60">It joins everyone else sitting right now.</p>
        </div>
        <button onClick={() => navigate("/home")} className="rounded-xl border border-mist/25 px-6 py-2.5 text-sm hover:border-sea hover:text-sea">
          Return home
        </button>
      </div>
    );
  }

  if (ended) {
    return (
      <div className="rise-in mx-auto flex max-w-sm flex-col items-center gap-5 pt-16 text-center">
        <h2 className="font-display text-xl">How did that feel?</h2>
        <div className="flex gap-3">
          {[1, 2, 3, 4, 5].map((n) => (
            <button
              key={n}
              onClick={() => setMood(n)}
              aria-label={`Mood ${n} of 5`}
              className={`h-11 w-11 rounded-full border text-lg ${mood === n ? "border-dawn bg-dawn/20 text-dawn" : "border-mist/25 text-mist/60"}`}
            >
              {["☁︎", "🌫", "◌", "✦", "☀"][n - 1]}
            </button>
          ))}
        </div>
        <button
          disabled={!mood}
          onClick={() => void saveSession()}
          className="w-full rounded-xl bg-dawn py-3 font-medium text-dusk disabled:opacity-40"
        >
          Save session
        </button>
      </div>
    );
  }

  const sleepDim = setup.mode === "sleep";
  const bodyScanIndex = isBodyScan ? Math.floor((elapsedMs / Math.max(1, totalMs)) * regionCount()) % regionCount() : -1;

  return (
    <div className={`fixed inset-0 z-50 flex flex-col items-center justify-between transition-colors duration-[2000ms] ${sleepDim ? "bg-black" : "bg-dusk"} px-6 py-10`}>
      <header className="flex w-full items-center justify-between">
        <span className={`text-sm ${sleepDim ? "text-mist/30" : "text-mist/60"}`}>
          {setup.guidedTitle || MODES.find((m) => m.id === setup.mode)?.label}
        </span>
        <button onClick={() => { endSession(false); onEnd(); }} className={`text-sm underline-offset-4 ${sleepDim ? "text-mist/30" : "text-mist/50 hover:text-mist"} hover:underline`}>
          End early
        </button>
      </header>

      <div className="relative flex items-center justify-center">
        <TimerRing remainingMs={remainingMs} totalMs={totalMs} dim={sleepDim} />
        {isBodyScan ? (
          <div className="absolute"><BodyOutline activeIndex={bodyScanIndex} /><p className="mt-2 text-center text-xs text-mist/60">{regionLabel(bodyScanIndex)}</p></div>
        ) : setup.mode === "pattern" ? (
          <PacerOverlay pattern={pattern} startRef={startedAt} />
        ) : (
          <div className="absolute flex flex-col items-center gap-3">
            <BreathOrb size={130} label={phaseAt(pattern, (now - startedAt) / 1000).label} />
            {setup.mode === "mantra" && setup.mantra && (
              <p className="max-w-xs text-center font-display text-lg italic text-mist/80">{setup.mantra}</p>
            )}
          </div>
        )}
      </div>

      <footer className={`text-center text-sm tabular-nums ${sleepDim ? "text-mist/30" : "text-mist/60"}`}>
        {fmt(remainingMs)}
        {user?.showOnMap && !user?.ghostMode && presence.connected && (
          <p className="mt-1 text-xs text-sea/80">Sharing an anonymous dot on the world map</p>
        )}
      </footer>
    </div>
  );
}

function PacerOverlay({ pattern, startRef }: { pattern: BreathPattern; startRef: number }) {
  const now = useNow(100);
  const phase = phaseAt(pattern, (now - startRef) / 1000);
  return (
    <div className="absolute rounded-full border border-mist/20 bg-dusk/70 px-6 py-3 text-lg tracking-wide backdrop-blur">
      {phase.label}
    </div>
  );
}

function TimerRing({ remainingMs, totalMs, dim }: { remainingMs: number; totalMs: number; dim: boolean }) {
  const frac = totalMs === 0 ? 0 : remainingMs / totalMs;
  const R = 118;
  const C = 2 * Math.PI * R;
  return (
    <svg width="260" height="260" viewBox="0 0 260 260" role="timer" aria-label={`${Math.ceil(remainingMs / 60000)} minutes remaining`}>
      <circle cx="130" cy="130" r={R} fill="none" stroke="#1B2044" strokeWidth="3" />
      <circle
        cx="130"
        cy="130"
        r={R}
        fill="none"
        stroke={dim ? "#33395f" : "#6FD8C7"}
        strokeWidth="4"
        strokeLinecap="round"
        strokeDasharray={C}
        strokeDashoffset={C * (1 - frac)}
        transform="rotate(-90 130 130)"
        style={{ transition: "stroke-dashoffset 500ms linear" }}
      />
    </svg>
  );
}

function fmt(ms: number): string {
  const s = Math.ceil(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
}
