import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import * as audio from "../lib/audio/engine";

interface SoundRow { id: string; title: string; category: string; source: string; license: string; synthParams: any }
interface GuidedRow { id: string; title: string; category: string; teacher: string; durationSec: number }
interface ProgramRow { slug: string; title: string; description: string; lengthDays: number; days: any[]; completed: number[] }

export default function LibraryPage() {
  const [tab, setTab] = useState<"sounds" | "guided" | "programs">("sounds");
  const [sounds, setSounds] = useState<SoundRow[]>([]);
  const [guided, setGuided] = useState<GuidedRow[]>([]);
  const [programs, setPrograms] = useState<ProgramRow[]>([]);
  const navigate = useNavigate();

  useEffect(() => {
    void api.get("/sounds").then((d) => setSounds(d.sounds)).catch(() => {});
    void api.get("/guided").then((d) => setGuided(d.guided)).catch(() => {});
    void api.get("/programs").then((d) => setPrograms(d.programs)).catch(() => {});
  }, []);

  return (
    <Layout title="Library">
      <div className="rise-in space-y-5">
        <Tabs value={tab} onChange={setTab} />
        {tab === "sounds" && (
          <ul className="space-y-2">
            {sounds.map((s) => (
              <li key={s.id} className="flex items-center justify-between rounded-xl border border-mist/10 bg-veil/40 p-3">
                <div>
                  <div className="font-medium">{s.title}</div>
                  <div className="text-xs text-mist/50">
                    {s.category} · {s.source === "synthesized" ? "generated in-app, CC0" : s.license}
                  </div>
                </div>
                <button
                  onClick={() => (s.synthParams ? audio.startSound(s.id, s.synthParams) : undefined)}
                  onDoubleClick={() => audio.stopAllSounds()}
                  aria-label={`Preview ${s.title}. Double-click to stop all sound.`}
                  className="rounded-full border border-sea/50 px-4 py-1.5 text-sm text-sea hover:bg-sea/10"
                >
                  ▷ Preview
                </button>
              </li>
            ))}
            <li className="pt-2 text-xs leading-relaxed text-mist/45">
              Starter library is generated locally with Web Audio — license-clean and fully offline. Real recordings
              (Freesound / Internet Archive / BBC) attach through the admin panel with per-file attribution.
            </li>
          </ul>
        )}
        {tab === "guided" && (
          <ul className="space-y-2">
            {guided.map((g) => (
              <li key={g.id} className="rounded-xl border border-mist/10 bg-veil/40 p-3">
                <div className="flex justify-between">
                  <span className="font-medium">{g.title}</span>
                  <span className="text-xs text-mist/50">{Math.round(g.durationSec / 60)} min</span>
                </div>
                <div className="mt-0.5 flex items-center justify-between">
                  <span className="text-xs capitalize text-mist/50">{g.category} · {g.teacher}</span>
                  <button
                    onClick={() => navigate(`/session?mode=guided&guidedId=${g.id}&minutes=${Math.max(1, Math.round(g.durationSec / 60))}`)}
                    className="rounded-full bg-dawn px-4 py-1.5 text-sm font-medium text-dusk"
                  >
                    Begin
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
        {tab === "programs" && (
          <ul className="space-y-3">
            {programs.map((p) => {
              const doneSet = new Set(p.completed.map((c: any) => (typeof c === "object" ? c.dayIndex : c)));
              const nextDay = p.days.findIndex((_, i) => !doneSet.has(i));
              return (
                <li key={p.slug} className="rounded-xl border border-mist/10 bg-veil/40 p-4">
                  <div className="flex justify-between font-display text-lg">{p.title}<span className="text-sm text-mist/50">{doneSet.size}/{p.lengthDays}</span></div>
                  <p className="mt-1 text-sm text-mist/60">{p.description}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-dusk">
                    <div className="h-full rounded-full bg-sea transition-all" style={{ width: `${(doneSet.size / p.lengthDays) * 100}%` }} />
                  </div>
                  {nextDay >= 0 && nextDay < p.lengthDays && (
                    <ProgramDayButton program={p} dayIndex={nextDay} day={p.days[nextDay]} />
                  )}
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </Layout>
  );
}

function ProgramDayButton({ program, dayIndex, day }: { program: ProgramRow; dayIndex: number; day: any }) {
  const [done, setDone] = useState(false);
  if (done) return <span className="mt-3 inline-block text-sm text-sea">✓ Day complete — see you tomorrow</span>;
  return (
    <button
      onClick={async () => {
        await api.post(`/programs/${program.slug}/complete`, { dayIndex }).catch(() => {});
        setDone(true);
      }}
      className="mt-3 w-full rounded-lg border border-dawn/60 py-2 text-sm text-dawn hover:bg-dawn/10"
    >
      Today: {day.title} ({day.minutes} min)
    </button>
  );
}

function Tabs({ value, onChange }: { value: string; onChange: (v: "sounds" | "guided" | "programs") => void }) {
  const opts = [
    ["sounds", "Sounds"],
    ["guided", "Guided"],
    ["programs", "Programs"],
  ] as const;
  return (
    <div role="tablist" className="flex gap-2">
      {opts.map(([id, label]) => (
        <button
          key={id}
          role="tab"
          aria-selected={value === id}
          onClick={() => onChange(id)}
          className={`rounded-full px-4 py-1.5 text-sm ${value === id ? "bg-sea/20 text-sea" : "bg-veil/60 text-mist/55"}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
