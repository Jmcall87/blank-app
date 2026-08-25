import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { BreathOrb } from "../components/Breath";
import { useAuth } from "../hooks/useAuth";

export default function LandingPage() {
  const { user } = useAuth();
  const spineRef = useRef<SVGPathElement>(null);

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const frac = max > 0 ? window.scrollY / max : 0;
      if (spineRef.current) {
        spineRef.current.style.strokeDashoffset = String(1200 * (1 - frac));
        const hue = ["#6FD8C7", "#5CA8FF", "#8B7FD6", "#E8785A", "#F2A65A"];
        spineRef.current.style.stroke = hue[Math.min(hue.length - 1, Math.floor(frac * hue.length))];
      }
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div className="relative min-h-full overflow-x-clip">
      <svg className="pointer-events-none absolute inset-y-0 left-4 h-full w-8 sm:left-10" aria-hidden preserveAspectRatio="none" viewBox="0 0 40 1000">
        <path d="M20 0 C20 150 8 250 20 400 C32 550 12 700 20 850 C24 920 20 960 20 1000" fill="none" stroke="#1B2044" strokeWidth="2.5" />
        <path
          ref={spineRef}
          d="M20 0 C20 150 8 250 20 400 C32 550 12 700 20 850 C24 920 20 960 20 1000"
          fill="none"
          stroke="#6FD8C7"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray="1200"
          strokeDashoffset="1200"
        />
      </svg>

      <main className="mx-auto max-w-3xl px-6 pb-24 pt-16 sm:pl-20">
        <section className="rise-in flex flex-col items-center gap-10 py-14 text-center">
          <BreathOrb size={200} />
          <div>
            <h1 className="font-display text-4xl leading-tight sm:text-5xl">
              Right now,
              <br />
              someone is sitting still.
            </h1>
            <p className="mx-auto mt-5 max-w-md text-base leading-relaxed text-mist/65">
              Presence is a meditation practice woven into a living map of everyone else who chose this moment too.
              Anonymous by default. Quiet by design.
            </p>
          </div>
          <Link
            to={user ? "/home" : "/auth"}
            className="rounded-xl bg-dawn px-8 py-3.5 font-medium text-dusk transition-transform hover:scale-[1.02]"
          >
            {user ? "Return to your practice" : "Begin quietly"}
          </Link>
        </section>

        <Section n="01" title="A timer that breathes with you">
          Box breathing, 4-7-8, coherent breathing — each pattern has its own pacer. Interval bells, singing bowls and
          rain generated right on your device, so your practice works offline, forever.
        </Section>

        <Section n="02" title="The world, meditating">
          A soft globe of anonymous dots, shifted kilometers away from every real person before it ever leaves the
          server. Watch dawn move across the practitioners. Replay the last day of collective stillness.
        </Section>

        <Section n="03" title="Circles for the people you know">
          Invite-only spaces with per-person location precision and one-tap Ghost Mode. Schedule sits, send kudos,
          keep everything else out.
        </Section>

        <Section n="04" title="Your AI, your rules">
          Bring any provider's key — Anthropic, OpenAI, Gemini or your own endpoint. Encrypted server-side. It drafts
          meditations you can hear in any voice, reflects on journal entries gently, and never diagnoses anything.
        </Section>

        <footer className="pt-10 text-center text-xs text-mist/40">
          Presence · dark palette, slow motion, no infinite feeds.
        </footer>
      </main>
    </div>
  );
}

function Section({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <section className="rise-in border-t border-mist/10 py-12 pl-2">
      <span className="text-xs tracking-[0.3em] text-sea/70">{n}</span>
      <h2 className="mt-2 font-display text-2xl">{title}</h2>
      <p className="mt-3 max-w-lg text-sm leading-relaxed text-mist/60">{children}</p>
    </section>
  );
}
