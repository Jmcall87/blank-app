import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { HeatmapCalendar } from "../components/Breath";

export default function StatsPage() {
  const [stats, setStats] = useState<any>(null);
  useEffect(() => {
    void api.get("/stats").then(setStats).catch(() => {});
  }, []);

  const maxWeekMin = Math.max(10, ...(stats?.week?.map((w: any) => w.minutes) ?? []));
  const moods = stats?.moodTrend ?? [];

  return (
    <Layout title="Your practice">
      <div className="rise-in space-y-8">
        <div className="grid grid-cols-3 gap-3 text-center">
          <div className="rounded-xl border border-mist/10 bg-veil/50 p-4">
            <div className="font-display text-3xl tabular-nums text-dawn">{stats?.streak ?? "—"}</div>
            <div className="text-xs text-mist/55">day streak</div>
          </div>
          <div className="rounded-xl border border-mist/10 bg-veil/50 p-4">
            <div className="font-display text-3xl tabular-nums">{stats?.totalMinutes ?? "—"}</div>
            <div className="text-xs text-mist/55">total minutes</div>
          </div>
          <div className="rounded-xl border border-mist/10 bg-veil/50 p-4">
            <div className="font-display text-3xl tabular-nums text-sea">{(stats?.days ?? []).length}</div>
            <div className="text-xs text-mist/55">days practiced</div>
          </div>
        </div>

        <section>
          <h2 className="mb-3 text-sm uppercase tracking-widest text-mist/50">This week</h2>
          <div className="flex h-32 items-end gap-2" role="img" aria-label="Minutes practiced per day this week">
            {(stats?.week ?? []).map((d: any, i: number) => (
              <div key={i} className="flex flex-1 flex-col items-center gap-1">
                <div
                  className={`w-full rounded-t-md ${d.minutes ? "bg-sea/70" : "bg-veil"}`}
                  style={{ height: `${Math.max(4, (d.minutes / maxWeekMin) * 100)}%` }}
                  title={`${d.minutes} min`}
                />
                <span className="text-[10px] text-mist/45">{["S", "M", "T", "W", "T", "F", "S"][new Date(d.day).getDay()]}</span>
              </div>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-3 text-sm uppercase tracking-widest text-mist/50">Consistency</h2>
          <HeatmapCalendar days={stats?.days ?? []} />
        </section>

        {moods.length > 0 && (
          <section>
            <h2 className="mb-3 text-sm uppercase tracking-widest text-mist/50">Mood after practice (14 days)</h2>
            <svg viewBox="0 0 280 60" className="w-full" role="img" aria-label="Post-session mood trend">
              <polyline
                fill="none"
                stroke="#F2A65A"
                strokeWidth="2.5"
                strokeLinecap="round"
                points={moods
                  .map((m: any, i: number) =>
                    m.mood !== null ? `${5 + i * 20},${55 - ((m.mood - 1) / 4) * 45}` : null
                  )
                  .filter(Boolean)
                  .join(" ")}
              />
              {moods.map((m: any, i: number) =>
                m.mood !== null ? (
                  <circle key={i} cx={5 + i * 20} cy={55 - ((m.mood - 1) / 4) * 45} r="3" fill="#F2A65A" />
                ) : null
              )}
            </svg>
          </section>
        )}
      </div>
    </Layout>
  );
}
