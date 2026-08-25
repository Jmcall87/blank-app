import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";

export default function AdminPage() {
  const [sounds, setSounds] = useState<any[]>([]);
  const [form, setForm] = useState({ id: "", title: "", category: "nature", durationSec: 600, audioUrl: "", source: "", license: "" });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    void api.get("/sounds").then((d) => setSounds(d.sounds)).catch(() => {});
  }, []);

  async function add() {
    try {
      await api.post("/admin/sounds", {
        ...form,
        durationSec: Number(form.durationSec),
        audioUrl: form.audioUrl || undefined,
      });
      setMsg("Sound added. Attribution stored in the license field.");
      setForm({ ...form, id: "", title: "", audioUrl: "", source: "", license: "" });
      await api.get("/sounds").then((d) => setSounds(d.sounds));
    } catch (e: any) {
      alert(e.message);
    }
  }

  return (
    <Layout title="Admin · Library">
      <div className="rise-in space-y-6">
        <p className="rounded-xl border border-dawn/30 bg-dawn/10 p-3 text-xs leading-relaxed text-mist/75">
          Scale the library here — one verified file at a time, with attribution. Ingestion sources: Freesound.org (API key,
          per-file CC licenses), Internet Archive (public domain), BBC Sound Effects (RemArc licence: personal, non-commercial).
          Nothing ships without a recorded license.
        </p>

        <section className="space-y-2 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h2 className="font-medium">Add a sound</h2>
          <div className="grid gap-2 sm:grid-cols-2">
            <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="Title" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <input value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} placeholder="Category" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <input value={form.audioUrl} onChange={(e) => setForm({ ...form, audioUrl: e.target.value })} placeholder="Audio URL (self-hosted or Storage)" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea sm:col-span-2" />
            <input value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Source (e.g., Internet Archive)" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <input value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} placeholder="License + attribution" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
          </div>
          <button onClick={add} disabled={!form.title.trim()} className="w-full rounded-lg bg-dawn py-2 font-medium text-dusk disabled:opacity-40">Add sound</button>
          {msg && <p role="status" className="text-xs text-sea">{msg}</p>}
        </section>

        <ul className="space-y-1 text-sm">
          {sounds.filter((s) => s.source !== "synthesized").map((s) => (
            <li key={s.id} className="flex items-center justify-between rounded-lg bg-veil/40 px-3 py-2">
              <span>
                {s.title} <span className="text-xs text-mist/45">{s.license}</span>
              </span>
              <button onClick={() => void api.del(`/admin/sounds/${s.id}`).then(() => api.get("/sounds").then((d) => setSounds(d.sounds)))} className="text-xs text-ember hover:underline">
                Delete
              </button>
            </li>
          ))}
        </ul>
      </div>
    </Layout>
  );
}
