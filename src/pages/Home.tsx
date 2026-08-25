import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useAuth } from "../hooks/useAuth";
import { Layout } from "../components/Layout";
import { BreathOrb, Odometer } from "../components/Breath";
import { fetchQuote } from "../lib/enrichment";

export default function HomePage() {
  const { user } = useAuth();
  const [stats, setStats] = useState<any>(null);
  const [count, setCount] = useState<number>(0);
  const [quote, setQuote] = useState<string>("");

  useEffect(() => {
    void api.get("/stats").then(setStats).catch(() => {});
    const load = () => void api.get("/map/summary").then((d) => setCount(d.liveCount)).catch(() => {});
    load();
    const id = setInterval(load, 15000);
    void fetchQuote().then(setQuote).catch(() => {});
    return () => clearInterval(id);
  }, []);

  const rec = stats?.recommendation;

  return (
    <Layout>
      <div className="rise-in space-y-8">
        <section className="flex items-center gap-6">
          <BreathOrb size={110} />
          <div>
            <h1 className="font-display text-2xl">
              {greeting()}, {user?.displayName}
            </h1>
            <p className="mt-1 text-sm text-mist/60">
              <Odometer value={count} className="text-sea text-lg font-medium" /> people meditating right now
            </p>
          </div>
        </section>

        <div className="grid grid-cols-2 gap-3">
          <StatCard label="Day streak" value={stats ? `${stats.streak}` : "—"} />
          <StatCard label="Total minutes" value={stats ? `${stats.totalMinutes}` : "—"} />
        </div>

        <Link
          to="/session"
          className="block rounded-2xl bg-gradient-to-br from-sea/25 to-dawn/20 p-6 transition-transform hover:scale-[1.01]"
        >
          <p className="text-xs uppercase tracking-widest text-mist/60">Suggested for you</p>
          <p className="mt-1 font-display text-xl">{rec?.title ?? "A quiet sit"}</p>
          <p className="mt-1 text-sm text-mist/70">{rec?.reason ?? "Ten minutes is enough."}</p>
          <span className="mt-4 inline-block rounded-full bg-dusk/70 px-4 py-2 text-sm">Sit now →</span>
        </Link>

        <section className="grid gap-3 sm:grid-cols-3">
          <QuickCard to="/library" title="Library" sub="Sounds · Guided · Programs" />
          <QuickCard to="/map" title="World map" sub="Who's sitting where" />
          <QuickCard to="/journal" title="Journal" sub="Notes & reflections" />
        </section>

        {quote && (
          <blockquote className="rounded-xl border border-mist/10 bg-veil/50 p-5 text-sm italic leading-relaxed text-mist/75">
            {quote}
          </blockquote>
        )}
      </div>
    </Layout>
  );
}

function greeting(): string {
  const h = new Date().getHours();
  return h < 5 ? "Still awake" : h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-mist/10 bg-veil/50 p-4">
      <div className="font-display text-2xl tabular-nums">{value}</div>
      <div className="mt-0.5 text-xs text-mist/55">{label}</div>
    </div>
  );
}

function QuickCard({ to, title, sub }: { to: string; title: string; sub: string }) {
  return (
    <Link to={to} className="rounded-xl border border-mist/10 bg-veil/40 p-4 transition-colors hover:border-sea/50">
      <div className="font-medium">{title}</div>
      <div className="mt-0.5 text-xs text-mist/55">{sub}</div>
    </Link>
  );
}
