import { Hono } from "hono";
import { db } from "../db";
import { requireAuth, currentUser, type UserRow } from "../auth";
import { getSettingsFor, getAICompletion } from "../ai";
import { encryptSecret } from "../crypto";

const aiRoutes = new Hono();

aiRoutes.put("/settings", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const provider = ["anthropic", "openai", "google", "custom"].includes(body.provider) ? body.provider : null;
  if (!provider) return c.json({ error: "provider must be anthropic | openai | google | custom" }, 400);
  const apiKey = String(body.apiKey || "").trim();
  const existing = db.prepare("SELECT encrypted_api_key FROM ai_provider_settings WHERE user_id = ?").get(u.id) as any;
  let encrypted: string;
  if (!apiKey && existing) encrypted = existing.encrypted_api_key;
  else {
    if (apiKey.length < 8) return c.json({ error: "API key too short" }, 400);
    encrypted = encryptSecret(apiKey);
  }
  db.prepare(
    `INSERT INTO ai_provider_settings (user_id, provider, encrypted_api_key, endpoint_url, model, updated_at)
     VALUES (?, ?, ?, ?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET provider = excluded.provider, encrypted_api_key = excluded.encrypted_api_key,
       endpoint_url = excluded.endpoint_url, model = excluded.model, updated_at = excluded.updated_at`
  ).run(u.id, provider, encrypted, body.endpointUrl ? String(body.endpointUrl).slice(0, 300) : null, body.model ? String(body.model).slice(0, 100) : null, Date.now());
  return c.json({ ok: true });
});

aiRoutes.get("/settings", (c) => {
  const u = currentUser(c) as UserRow;
  const row = db.prepare("SELECT provider, endpoint_url, model FROM ai_provider_settings WHERE user_id = ?").get(u.id) as any;
  const hasKey = !!db.prepare("SELECT user_id FROM ai_provider_settings WHERE user_id = ?").get(u.id);
  return c.json({ configured: hasKey, provider: row?.provider ?? null, endpointUrl: row?.endpoint_url ?? null, model: row?.model ?? null });
});

aiRoutes.delete("/settings", (c) => {
  db.prepare("DELETE FROM ai_provider_settings WHERE user_id = ?").run(currentUser(c).id);
  return c.json({ ok: true });
});

async function withAI(
  c: any,
  build: (complete: (messages: { role: "system" | "user"; content: string }[], opts?: { maxTokens?: number }) => Promise<string>) => Promise<any>,
  fallback: () => any
) {
  const u = currentUser(c) as UserRow;
  const settings = getSettingsFor(u.id);
  if (!settings) return c.json(fallback());
  try {
    return await c.json(
      await build(async (messages, opts) =>
        getAICompletion(settings, messages as any, { maxTokens: opts?.maxTokens ?? 500 })
      )
    );
  } catch (e: any) {
    console.error("[ai]", e?.message);
    return c.json({ ...fallback(), aiError: "AI request failed — showing built-in suggestion instead." });
  }
}

aiRoutes.post("/recommendations", async (c) => {
  const u = currentUser(c) as UserRow;
  await withAI(
    c,
    async (complete) => {
      const recent = db
        .prepare("SELECT session_type, duration_sec, mood, started_at FROM sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 15")
        .all(u.id) as any[];
      const summary = recent.map((s) => `${new Date(s.started_at).toISOString().slice(0, 10)} ${s.session_type} ${Math.round(s.duration_sec / 60)}min mood:${s.mood ?? "?"}`).join("; ");
      const text = await complete([
        { role: "system", content: "You are a gentle meditation guide. Recommend ONE next practice. Reply in strict JSON: {\"title\": string, \"reason\": string, \"kind\": \"guided|breathing|silent|sleep\", \"minutes\": number}. Keep reason under 25 words, warm and non-clinical." },
        { role: "user", content: `Recent practice history:\n${summary || "(none yet)"}` },
      ], { maxTokens: 200 });
      const parsed = JSON.parse(text.replace(/^```json?|```$/g, "").trim());
      return { recommendation: { title: String(parsed.title), reason: String(parsed.reason), kind: String(parsed.kind), minutes: Number(parsed.minutes) || 10 }, source: "ai" };
    },
    () => ({ recommendation: null, source: "fallback" })
  );
});

aiRoutes.post("/reflection", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const text = String(body.text || "").slice(0, 5000);
  await withAI(
    c,
    async (complete) => {
      const reflection = await complete([
        { role: "system", content: "You offer brief, warm, purely reflective journaling responses for a meditation app. Never diagnose, never advise medically, no therapy claims. 2–4 sentences. Gently notice themes and ask one open question." },
        { role: "user", content: text },
      ], { maxTokens: 250 });
      return { reflection, source: "ai" };
    },
    () => ({
      reflection: fallbackReflection(text),
      source: "fallback",
    })
  );
});

function fallbackReflection(text: string): string {
  const words = text.trim().split(/\s+/).length;
  const openers = [
    "You gave this some real attention today.",
    "There's honesty in what you wrote.",
    "Something here sounds worth sitting with.",
  ];
  const opener = openers[text.length % openers.length];
  return `${opener} ${words} words held a moment of your day. What did the practice feel like just before you stopped writing?`;
}

aiRoutes.post("/script", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const theme = String(body.theme || "calm").slice(0, 120);
  const minutes = Math.max(2, Math.min(30, Math.round(Number(body.minutes) || 5)));
  const tone = String(body.tone || "warm").slice(0, 40);
  await withAI(
    c,
    async (complete) => {
      const script = await complete([
        { role: "system", content:
          "You write guided meditation scripts for a meditation app. Use plain calming sentences. Mark pacing with tokens on their own lines: [pause N] (seconds) or [breathe 4-6 x3] or [breathe 4-7-8 x2]. No markdown, no headings, no lists." },
        { role: "user", content: `Write a ${minutes}-minute guided meditation about "${theme}" in a ${tone} tone.` },
      ], { maxTokens: 900 });
      return { script, source: "ai" };
    },
    () => ({ script: null, source: "fallback", note: "Configure an AI key to generate scripts." })
  );
});

aiRoutes.post("/mantra", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const intention = String(body.intention || "peace").slice(0, 120);
  await withAI(
    c,
    async (complete) => {
      const text = await complete([
        { role: "system", content: "Offer exactly three short mantra phrases (each 3–7 words), one per line, no numbering, for a meditation app." },
        { role: "user", content: `Intention: ${intention}` },
      ], { maxTokens: 120 });
      const options = text.split("\n").map((l) => l.replace(/^[-*\d.)\s]+/, "").trim()).filter(Boolean).slice(0, 3);
      return { options, source: "ai" };
    },
    () => ({ options: fallbackMantras(intention), source: "fallback" })
  );
});

function fallbackMantras(intention: string): string[] {
  return [`I welcome ${intention}`, `Breath by breath, ${intention}`, `Soft and steady`];
}

export default aiRoutes;
