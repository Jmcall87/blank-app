import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { useAuth } from "../hooks/useAuth";

export default function SettingsPage() {
  const { user, update, refresh } = useAuth();
  const navigate = useNavigate();
  const [aiForm, setAiForm] = useState({ provider: "anthropic", apiKey: "", endpointUrl: "", model: "" });
  const [aiInfo, setAiInfo] = useState<any>(null);
  const [zones, setZones] = useState<any[]>([]);
  const [habits, setHabits] = useState<any[]>([]);
  const [habitTrigger, setHabitTrigger] = useState("");
  const [habitLabel, setHabitLabel] = useState("");
  const [scriptTheme, setScriptTheme] = useState("");
  const [generatedScript, setGeneratedScript] = useState<string | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [voiceURI, setVoiceURI] = useState<string>("");
  const [savedMsg, setSavedMsg] = useState("");

  useEffect(() => {
    void api.get("/ai/settings").then(setAiInfo).catch(() => {});
    void api.get("/zones").then((d) => setZones(d.zones)).catch(() => {});
    void api.get("/habits").then((d) => setHabits(d.habits)).catch(() => {});
    const loadVoices = () => setVoices(window.speechSynthesis?.getVoices().filter((v) => v.lang.startsWith("en")) ?? []);
    loadVoices();
    window.speechSynthesis?.addEventListener("voiceschanged", loadVoices);
    return () => window.speechSynthesis?.removeEventListener("voiceschanged", loadVoices);
  }, []);

  async function saveAI() {
    try {
      await api.put("/ai/settings", aiForm);
      setSavedMsg("AI provider saved. Key is encrypted server-side.");
      setAiForm({ ...aiForm, apiKey: "" });
      await api.get("/ai/settings").then(setAiInfo);
    } catch (e: any) {
      alert(e.message);
    }
  }

  async function removeAI() {
    await api.del("/ai/settings");
    await api.get("/ai/settings").then(setAiInfo);
  }

  async function addZoneHere() {
    navigator.geolocation?.getCurrentPosition(
      async (pos) => {
        await api.post("/zones", { centerLat: pos.coords.latitude, centerLng: pos.coords.longitude, radiusM: 1500 });
        await api.get("/zones").then((d) => setZones(d.zones));
      },
      () => alert("Location permission needed to place a privacy zone."),
      { timeout: 10000 }
    );
  }

  async function generateScript() {
    try {
      const d = await api.post<{ script: string | null; note?: string }>("/ai/script", { theme: scriptTheme || "coming home to the breath", minutes: 6 });
      if (d.script) setGeneratedScript(d.script);
      else setGeneratedScript(d.note ?? "Configure an AI key first.");
    } catch (e: any) {
      setGeneratedScript(e.message);
    }
  }

  return (
    <Layout title="You">
      <div className="rise-in space-y-6">
        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h2 className="font-medium">Profile</h2>
          <label className="block text-sm text-mist/60">
            Display name
            <input
              defaultValue={user?.displayName}
              onBlur={(e) => void update({ displayName: e.target.value })}
              className="mt-1 w-full rounded-lg border border-mist/20 bg-dusk p-2 text-mist outline-none focus:border-sea"
            />
          </label>
        </section>

        <section className="flex items-center justify-between rounded-xl border border-mist/10 bg-veil/40 p-4">
          <div>
            <div className="font-medium">Ghost Mode</div>
            <p className="text-xs text-mist/55">Invisible everywhere; recent location history deleted.</p>
          </div>
          <button role="switch" aria-checked={!!user?.ghostMode} onClick={() => void update({ ghostMode: !user?.ghostMode })} className={`relative h-7 w-12 rounded-full ${user?.ghostMode ? "bg-ember" : "bg-dusk border border-mist/25"}`}>
            <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${user?.ghostMode ? "left-6" : "left-1"}`} />
          </button>
        </section>

        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Privacy zones</h2>
            <button onClick={addZoneHere} className="rounded-lg border border-sea/50 px-3 py-1.5 text-xs text-sea hover:bg-sea/10">
              + Zone at my location
            </button>
          </div>
          <p className="text-xs leading-relaxed text-mist/55">
            Dots inside a zone are never broadcast or stored — home, work, anywhere. Zones apply before data leaves the server.
          </p>
          <ul className="space-y-1 text-sm">
            {zones.map((z) => (
              <li key={z.id} className="flex items-center justify-between rounded-lg bg-dusk/70 px-3 py-2">
                <span>{z.radiusM} m around {z.centerLat.toFixed(2)}, {z.centerLng.toFixed(2)}</span>
                <button
                  onClick={() => void api.del(`/zones/${z.id}`).then(() => api.get("/zones").then((d) => setZones(d.zones)))}
                  className="text-xs text-ember hover:underline"
                >
                  Remove
                </button>
              </li>
            ))}
            {zones.length === 0 && <li className="text-xs text-mist/45">No zones yet.</li>}
          </ul>
        </section>

        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-medium">Habit stacking</h2>
          </div>
          <p className="text-xs text-mist/55">Attach a sit to something you already do.</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input value={habitTrigger} onChange={(e) => setHabitTrigger(e.target.value)} placeholder="After I make coffee…" className="flex-1 rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <input value={habitLabel} onChange={(e) => setHabitLabel(e.target.value)} placeholder="→ 5-minute sit" className="flex-1 rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <button
              onClick={() =>
                void api.post("/habits", { triggerText: habitTrigger, label: habitLabel }).then(() => {
                  setHabitTrigger("");
                  setHabitLabel("");
                  return api.get("/habits").then((d) => setHabits(d.habits));
                })
              }
              disabled={!habitTrigger.trim()}
              className="rounded-lg bg-dawn px-4 py-2 font-medium text-dusk disabled:opacity-40"
            >
              Add
            </button>
          </div>
          <ul className="space-y-1">
            {habits.map((h) => (
              <li key={h.id} className="flex items-center justify-between rounded-lg bg-dusk/70 px-3 py-2 text-sm">
                <span>
                  {h.triggerText} <strong className="text-sea">{h.label}</strong>
                </span>
                <button
                  onClick={() => void api.post(`/habits/${h.id}/done`).then(() => api.get("/habits").then((d) => setHabits(d.habits)))}
                  className="text-xs text-sea hover:underline"
                >
                  Did it ✓
                </button>
              </li>
            ))}
          </ul>
        </section>

        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h2 className="font-medium">AI provider</h2>
          <p className="text-xs leading-relaxed text-mist/55">
            Bring your own key — Anthropic, OpenAI, Google Gemini, or any OpenAI-compatible endpoint. Keys are AES-256-GCM encrypted
            server-side and never sent back to this page.
          </p>
          {aiInfo?.configured && (
            <p className="text-sm text-sea">
              Active: {aiInfo.provider}{aiInfo.model ? ` (${aiInfo.model})` : ""}
              <button onClick={removeAI} className="ml-3 text-xs text-ember hover:underline">Remove key</button>
            </p>
          )}
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={aiForm.provider} onChange={(e) => setAiForm({ ...aiForm, provider: e.target.value })} className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea">
              <option value="anthropic">Anthropic</option>
              <option value="openai">OpenAI</option>
              <option value="google">Google AI</option>
              <option value="custom">Custom (OpenAI-compatible)</option>
            </select>
            <input type="password" value={aiForm.apiKey} onChange={(e) => setAiForm({ ...aiForm, apiKey: e.target.value })} placeholder="API key" autoComplete="off" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            {aiForm.provider === "custom" && (
              <>
                <input value={aiForm.endpointUrl} onChange={(e) => setAiForm({ ...aiForm, endpointUrl: e.target.value })} placeholder="https://your-endpoint/v1" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea sm:col-span-2" />
              </>
            )}
            <input value={aiForm.model} onChange={(e) => setAiForm({ ...aiForm, model: e.target.value })} placeholder="Model override (optional)" className="rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea sm:col-span-2" />
          </div>
          <button onClick={saveAI} disabled={!aiForm.apiKey && !aiInfo?.configured} className="rounded-lg bg-dawn px-5 py-2 font-medium text-dusk disabled:opacity-40">
            Save provider
          </button>
          {savedMsg && <p role="status" className="text-xs text-sea">{savedMsg}</p>}
        </section>

        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h2 className="font-medium">Narrator voice</h2>
          <p className="text-xs text-mist/55">Used for guided scripts and mantras. Voices come from your device.</p>
          <select value={voiceURI} onChange={(e) => setVoiceURI(e.target.value)} onBlur={() => localStorage.setItem("presence.voice", voiceURI)} className="w-full rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea">
            <option value="">System default</option>
            {voices.map((v) => (
              <option key={v.voiceURI} value={v.voiceURI}>
                {v.name} ({v.lang})
              </option>
            ))}
          </select>
        </section>

        <section className="space-y-3 rounded-xl border border-mist/10 bg-veil/40 p-4">
          <h2 className="font-medium">Draft a guided meditation</h2>
          <p className="text-xs text-mist/55">Uses your AI provider. Scripts are narrated with the voice above.</p>
          <div className="flex gap-2">
            <input value={scriptTheme} onChange={(e) => setScriptTheme(e.target.value)} placeholder="Theme — e.g., patience with traffic" className="flex-1 rounded-lg border border-mist/20 bg-dusk p-2 outline-none focus:border-sea" />
            <button onClick={generateScript} className="rounded-lg border border-sea/50 px-4 py-2 text-sm text-sea hover:bg-sea/10">Draft</button>
          </div>
          {generatedScript && (
            <pre className="max-h-64 overflow-auto whitespace-pre-wrap rounded-lg bg-dusk/80 p-3 text-xs leading-relaxed text-mist/75">{generatedScript}</pre>
          )}
        </section>

        {user?.isAdmin && (
          <button onClick={() => navigate("/admin")} className="w-full rounded-xl border border-dawn/50 py-3 text-sm text-dawn hover:bg-dawn/10">
            Admin · Sound library panel →
          </button>
        )}

        <div className="flex items-center justify-between pt-2">
          <LinkToStats />
          <button
            onClick={async () => {
              await api.post("/auth/logout");
              await refresh();
              navigate("/");
            }}
            className="text-sm text-mist/55 underline-offset-4 hover:text-mist hover:underline"
          >
            Sign out
          </button>
        </div>
      </div>
    </Layout>
  );
}

function LinkToStats() {
  return (
    <span className="text-sm text-mist/55">
      See your <a href="/stats" className="text-sea underline-offset-4 hover:underline">practice stats</a>
    </span>
  );
}
