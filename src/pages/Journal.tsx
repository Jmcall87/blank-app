import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";

interface Entry {
  id: string;
  sessionId: string | null;
  text: string;
  mood: string | null;
  aiReflection: string | null;
  createdAt: number;
}

const MOODS = ["calm", "restless", "heavy", "clear", "tender", "grateful"];

export default function JournalPage() {
  const [entries, setEntries] = useState<Entry[]>([]);
  const [text, setText] = useState("");
  const [mood, setMood] = useState<string>("");
  const [reflecting, setReflecting] = useState<string | null>(null);

  useEffect(() => {
    void refresh();
  }, []);

  async function refresh() {
    try {
      const d = await api.get("/journal");
      setEntries(d.entries);
    } catch {}
  }

  async function save() {
    if (!text.trim()) return;
    await api.post("/journal", { text, mood: mood || undefined });
    setText("");
    setMood("");
    await refresh();
  }

  async function reflect(entry: Entry) {
    setReflecting(entry.id);
    try {
      await api.post(`/journal/${entry.id}/reflect`, {});
      await refresh();
    } finally {
      setReflecting(null);
    }
  }

  return (
    <Layout title="Journal">
      <div className="rise-in space-y-6">
        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={4}
            placeholder="How did you arrive on the cushion today? Private by default — only you see this."
            className="w-full resize-none rounded-lg border border-mist/15 bg-dusk/60 p-3 outline-none placeholder:text-mist/35 focus:border-sea"
          />
          <div className="flex items-center justify-between">
            <select value={mood} onChange={(e) => setMood(e.target.value)} aria-label="Mood tag" className="rounded-lg border border-mist/20 bg-dusk px-3 py-2 text-sm">
              <option value="">Mood…</option>
              {MOODS.map((m) => (
                <option key={m}>{m}</option>
              ))}
            </select>
            <button onClick={save} disabled={!text.trim()} className="rounded-lg bg-dawn px-5 py-2 font-medium text-dusk disabled:opacity-40">
              Save entry
            </button>
          </div>
        </section>

        <ul className="space-y-4">
          {entries.map((e) => (
            <li key={e.id} className="rounded-xl border border-mist/10 bg-veil/40 p-4">
              <div className="flex justify-between text-xs text-mist/45">
                <span>{new Date(e.createdAt).toLocaleString()}</span>
                {e.mood && <span className="capitalize text-sea">{e.mood}</span>}
              </div>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-mist/85">{e.text}</p>
              {e.aiReflection && (
                <aside className="mt-3 rounded-lg bg-sea/10 p-3 text-sm italic leading-relaxed text-mist/75" aria-label="AI reflection">
                  {e.aiReflection}
                </aside>
              )}
              {!e.aiReflection && (
                <button onClick={() => void reflect(e)} disabled={reflecting === e.id} className="mt-3 text-xs text-sea underline-offset-4 hover:underline disabled:opacity-40">
                  {reflecting === e.id ? "Reflecting…" : "Ask for a gentle reflection"}
                </button>
              )}
            </li>
          ))}
          {entries.length === 0 && <li className="pt-6 text-center text-sm text-mist/45">Your journal is empty. Entries stay private.</li>}
        </ul>
      </div>
    </Layout>
  );
}
