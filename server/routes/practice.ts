import { Hono } from "hono";
import { db, newId } from "../db";
import { requireAuth, requireAdmin, currentUser, type UserRow } from "../auth";
import { jitterCoords, inZone, precisionRadius } from "../jitter";

const practice = new Hono();

const REVERSE_CACHE = new Map<string, { city: string | null; country: string | null; at: number }>();

async function reverseGeocode(lat: number, lng: number): Promise<{ city: string | null; country: string | null }> {
  const key = `${lat.toFixed(2)},${lng.toFixed(2)}`;
  const cached = REVERSE_CACHE.get(key);
  if (cached && Date.now() - cached.at < 86400_000) return { city: cached.city, country: cached.country };
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&zoom=10&addressdetails=1`,
      { headers: { "User-Agent": "Presence/0.1 (meditation app demo)" }, signal: AbortSignal.timeout(2500) }
    );
    if (!res.ok) throw new Error();
    const data = await res.json();
    const out = {
      city: (data?.address?.city || data?.address?.town || data?.address?.village || data?.address?.county || null) as string | null,
      country: (data?.address?.country || null) as string | null,
    };
    REVERSE_CACHE.set(key, { ...out, at: Date.now() });
    return out;
  } catch {
    REVERSE_CACHE.set(key, { city: null, country: null, at: Date.now() });
    return { city: null, country: null };
  }
}

practice.post("/sessions", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const durationSec = Math.max(0, Math.min(4 * 3600, Math.round(Number(body.durationSec) || 0)));
  if (durationSec < 5) return c.json({ error: "Session too short to record" }, 400);
  const id = newId("s");
  const startedAt = Number(body.startedAt) > 0 ? Number(body.startedAt) : Date.now() - durationSec * 1000;
  let approxLat: number | null = null;
  let approxLng: number | null = null;
  let city: string | null = null;
  let country: string | null = null;
  if (
    body.coords &&
    Number.isFinite(body.coords.lat) &&
    Number.isFinite(body.coords.lng) &&
    !inAnyZone(u.id, Number(body.coords.lat), Number(body.coords.lng))
  ) {
    const j = jitterCoords(Number(body.coords.lat), Number(body.coords.lng), id, 5 + (hash(id) % 50) / 10);
    approxLat = j.lat;
    approxLng = j.lng;
    ({ city, country } = await reverseGeocode(j.lat, j.lng));
  }
  db.prepare(
    `INSERT INTO sessions (id, user_id, started_at, ended_at, duration_sec, sound_id, guided_id, session_type, approx_lat, approx_lng, city, country, mood, rating_note)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    u.id,
    startedAt,
    startedAt + durationSec * 1000,
    durationSec,
    body.soundId ? String(body.soundId).slice(0, 64) : null,
    body.guidedId ? String(body.guidedId).slice(0, 64) : null,
    validType(body.sessionType),
    approxLat,
    approxLng,
    city,
    country,
    Number.isInteger(body.mood) ? Math.max(1, Math.min(5, body.mood)) : null,
    body.ratingNote ? String(body.ratingNote).slice(0, 280) : null
  );
  return c.json({ ok: true, id });
});

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function inAnyZone(userId: string, lat: number, lng: number): boolean {
  const zones = db.prepare("SELECT center_lat, center_lng, radius_m FROM privacy_zones WHERE user_id = ?").all(userId) as any[];
  return zones.some((z) => inZone(lat, lng, z));
}

function validType(v: any): string {
  return ["silent", "guided", "sleep", "focus", "breathing", "mantra"].includes(v) ? v : "silent";
}

practice.get("/sessions", (c) => {
  const u = currentUser(c) as UserRow;
  const rows = db
    .prepare("SELECT * FROM sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 200")
    .all(u.id) as any[];
  return c.json({
    sessions: rows.map((r) => ({
      id: r.id,
      startedAt: r.started_at,
      durationSec: r.duration_sec,
      soundId: r.sound_id,
      guidedId: r.guided_id,
      sessionType: r.session_type,
      mood: r.mood,
      ratingNote: r.rating_note,
    })),
  });
});

practice.get("/stats", (c) => {
  const u = currentUser(c) as UserRow;
  const dayMs = 86400_000;
  const today = startOfDay(Date.now());
  const all = db.prepare("SELECT started_at, duration_sec, mood FROM sessions WHERE user_id = ? AND started_at > ?").all(u.id, today - 365 * dayMs) as any[];
  const byDay = new Map<number, { sec: number; n: number; moods: number[] }>();
  for (const s of all) {
    const d = startOfDay(s.started_at);
    const e = byDay.get(d) ?? { sec: 0, n: 0, moods: [] as number[] };
    e.sec += s.duration_sec;
    e.n += 1;
    if (s.mood) e.moods.push(s.mood);
    byDay.set(d, e);
  }
  let streak = 0;
  for (let d = today; ; d -= dayMs) {
    if (byDay.has(d)) streak++;
    else if (d === today) continue;
    else break;
    if (d !== today && !byDay.has(d - dayMs)) break;
  }
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = today - (6 - i) * dayMs;
    const e = byDay.get(d);
    return { day: d, minutes: Math.round((e?.sec ?? 0) / 60), sessions: e?.n ?? 0 };
  });
  const moodTrend = Array.from({ length: 14 }, (_, i) => {
    const d = today - (13 - i) * dayMs;
    const e = byDay.get(d);
    const avg = e?.moods.length ? e.moods.reduce((a, b) => a + b, 0) / e.moods.length : null;
    return { day: d, mood: avg === null ? null : +avg.toFixed(2) };
  });
  const totalMin = Math.round(all.reduce((acc, s) => acc + s.duration_sec, 0) / 60);
  const recentTypes = db
    .prepare("SELECT session_type, sound_id, guided_id FROM sessions WHERE user_id = ? ORDER BY started_at DESC LIMIT 20")
    .all(u.id);
  const rec = recommend(recentTypes as any[]);
  return c.json({
    streak,
    totalMinutes: totalMin,
    days: [...byDay.entries()].map(([day, e]) => ({ day, minutes: Math.round(e.sec / 60), sessions: e.n })),
    week,
    moodTrend,
    recommendation: rec,
  });
});

export function recommend(recent: { session_type: string; sound_id: string | null; guided_id: string | null }[]): { title: string; reason: string; kind: string; ref?: string } {
  if (recent.length === 0)
    return { title: "Arriving", reason: "A gentle first sit — five minutes is plenty.", kind: "guided", ref: "guided_arriving" };
  const counts: Record<string, number> = {};
  for (const s of recent) counts[s.session_type] = (counts[s.session_type] ?? 0) + 1;
  const favorite = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
  const yesterday = Date.now() - 36 * 3600_000;
  const practicedRecently = recent.some(() => true);
  if (!practicedRecently) return { title: "Arriving", reason: "Ease back in with a short arrival practice.", kind: "guided", ref: "guided_arriving" };
  switch (favorite) {
    case "sleep":
      return { title: "Drifting Off", reason: "Sleep practices have been your anchor lately.", kind: "guided", ref: "guided_sleep" };
    case "guided":
      return { title: "A Calm Body", reason: "You respond well to guidance — try the body scan next.", kind: "guided", ref: "guided_bodycalm" };
    case "breathing":
      return { title: "Box Breathing", reason: "Deepen your breath work with a steadier pattern.", kind: "breathing", ref: "box" };
    default:
      if (Date.now() < yesterday) break;
      return { title: "Silent sit with rain", reason: "Balance guided days with open silence.", kind: "silent", ref: "rain_gentle" };
  }
  return { title: "Slow Ocean", reason: "A quiet nature loop suits your rhythm today.", kind: "silent", ref: "ocean_slow" };
}

export function startOfDay(ts: number): number {
  const d = new Date(ts);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

practice.post("/sessions/:id/kudos", async (c) => {
  const u = currentUser(c) as UserRow;
  const sessionId = String(c.req.param("id"));
  const target = db.prepare("SELECT user_id FROM sessions WHERE id = ?").get(sessionId) as any;
  if (!target) return c.json({ error: "Session not found" }, 404);
  if (target.user_id === u.id) return c.json({ error: "You cannot kudos your own session" }, 400);
  const sharesCircle = db
    .prepare(
      `SELECT 1 FROM circle_members a JOIN circle_members b ON a.circle_id = b.circle_id
       WHERE a.user_id = ? AND b.user_id = ?`
    )
    .get(u.id, target.user_id);
  if (!sharesCircle) return c.json({ error: "Only visible within shared circles" }, 403);
  try {
    db.prepare("INSERT INTO kudos (id, session_id, from_user_id, created_at) VALUES (?, ?, ?, ?)").run(newId("k"), sessionId, u.id, Date.now());
  } catch {
    return c.json({ ok: false, error: "Already sent" }, 409);
  }
  return c.json({ ok: true });
});

practice.get("/sounds", (c) => {
  const rows = db.prepare("SELECT * FROM sounds ORDER BY category, title").all() as any[];
  return c.json({
    sounds: rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      durationSec: r.duration_sec,
      tags: JSON.parse(r.tags_json),
      audioUrl: r.audio_url,
      source: r.source,
      license: r.license,
      synthParams: r.synth_params_json ? JSON.parse(r.synth_params_json) : null,
    })),
  });
});

practice.post("/admin/sounds", requireAdmin, async (c) => {
  const body = await c.req.json();
  const id = String(body.id || newId("snd")).slice(0, 64);
  db.prepare(
    `INSERT INTO sounds (id, title, category, duration_sec, tags_json, audio_url, source, license, synth_params_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    String(body.title || "Untitled"),
    String(body.category || "nature").slice(0, 32),
    Math.round(Number(body.durationSec) || 600),
    JSON.stringify(Array.isArray(body.tags) ? body.tags.slice(0, 12).map(String) : []),
    body.audioUrl ? String(body.audioUrl).slice(0, 500) : null,
    String(body.source || "upload").slice(0, 64),
    String(body.license || "Unverified — do not ship without license review").slice(0, 200),
    body.synthParams ? JSON.stringify(body.synthParams) : null
  );
  return c.json({ ok: true, id });
});

practice.delete("/admin/sounds/:id", requireAdmin, (c) => {
  db.prepare("DELETE FROM sounds WHERE id = ?").run(String(c.req.param("id")));
  return c.json({ ok: true });
});

practice.get("/guided", (c) => {
  const rows = db.prepare("SELECT * FROM guided_meditations ORDER BY category, title").all() as any[];
  return c.json({
    guided: rows.map((r) => ({
      id: r.id,
      title: r.title,
      category: r.category,
      teacher: r.teacher,
      durationSec: r.duration_sec,
      scriptText: r.script_text,
      audioUrl: r.audio_url,
      tags: JSON.parse(r.tags_json),
    })),
  });
});

practice.post("/admin/guided", requireAdmin, async (c) => {
  const body = await c.req.json();
  const id = String(body.id || newId("gm")).slice(0, 64);
  db.prepare(
    `INSERT INTO guided_meditations (id, title, category, teacher, duration_sec, audio_url, script_text, tags_json)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
  ).run(
    id,
    String(body.title || "Untitled"),
    String(body.category || "basics").slice(0, 32),
    String(body.teacher || "Presence").slice(0, 48),
    Math.round(Number(body.durationSec) || 300),
    body.audioUrl ? String(body.audioUrl).slice(0, 500) : null,
    body.scriptText ? String(body.scriptText).slice(0, 8000) : null,
    JSON.stringify(Array.isArray(body.tags) ? body.tags.map(String) : [])
  );
  return c.json({ ok: true, id });
});

practice.get("/journal", (c) => {
  const rows = db
    .prepare("SELECT * FROM journal_entries WHERE user_id = ? ORDER BY created_at DESC LIMIT 100")
    .all(currentUser(c).id) as any[];
  return c.json({
    entries: rows.map((r) => ({ id: r.id, sessionId: r.session_id, text: r.note_text, mood: r.mood, aiReflection: r.ai_reflection, createdAt: r.created_at })),
  });
});

practice.post("/journal", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const id = newId("j");
  db.prepare("INSERT INTO journal_entries (id, user_id, session_id, note_text, mood, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(
    id,
    u.id,
    body.sessionId ? String(body.sessionId) : null,
    String(body.text || "").slice(0, 5000),
    body.mood ? String(body.mood).slice(0, 24) : null,
    Date.now()
  );
  return c.json({ ok: true, id });
});

practice.delete("/journal/:id", (c) => {
  db.prepare("DELETE FROM journal_entries WHERE id = ? AND user_id = ?").run(String(c.req.param("id")), currentUser(c).id);
  return c.json({ ok: true });
});

practice.post("/journal/:id/reflect", async (c) => {
  const u = currentUser(c) as UserRow;
  const id = String(c.req.param("id"));
  const entry = db.prepare("SELECT * FROM journal_entries WHERE id = ? AND user_id = ?").get(id, u.id) as any;
  if (!entry) return c.json({ error: "Entry not found" }, 404);
  const { getSettingsFor, getAICompletion } = await import("../ai");
  const settings = getSettingsFor(u.id);
  let reflection: string;
  if (settings) {
    try {
      reflection = await getAICompletion(settings, [
        { role: "system", content: "You offer brief, warm, purely reflective journaling responses for a meditation app. Never diagnose, never advise medically, no therapy claims. 2–4 sentences. Gently notice themes and ask one open question." },
        { role: "user", content: entry.note_text },
      ], { maxTokens: 250 });
    } catch (e: any) {
      console.error("[ai] reflection failed:", e?.message);
      reflection = fallbackReflection(entry.note_text);
    }
  } else {
    reflection = fallbackReflection(entry.note_text);
  }
  db.prepare("UPDATE journal_entries SET ai_reflection = ? WHERE id = ?").run(reflection, id);
  return c.json({ ok: true, reflection });
});

function fallbackReflection(text: string): string {
  const words = text.trim().split(/\s+/).length;
  const openers = [
    "You gave this some real attention today.",
    "There's honesty in what you wrote.",
    "Something here sounds worth sitting with.",
  ];
  return `${openers[words % openers.length]} ${words} words held a moment of your day. What did the practice feel like just before you stopped writing?`;
}

practice.get("/programs", (c) => {
  const rows = db.prepare("SELECT * FROM programs ORDER BY length_days").all() as any[];
  const u = currentUser(c) as UserRow;
  const progress = db.prepare("SELECT program_slug, day_index, completed_at FROM program_progress WHERE user_id = ?").all(u.id) as any[];
  return c.json({
    programs: rows.map((r) => ({
      slug: r.slug,
      title: r.title,
      description: r.description,
      lengthDays: r.length_days,
      days: JSON.parse(r.days_json),
      completed: progress.filter((p) => p.program_slug === r.slug).map((p) => ({ dayIndex: p.day_index, completedAt: p.completed_at })),
    })),
  });
});

practice.post("/programs/:slug/complete", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const dayIndex = Math.max(0, Math.min(60, Math.round(Number(body.dayIndex))));
  db.prepare("INSERT OR REPLACE INTO program_progress (user_id, program_slug, day_index, completed_at) VALUES (?, ?, ?, ?)").run(
    u.id,
    String(c.req.param("slug")),
    dayIndex,
    Date.now()
  );
  return c.json({ ok: true });
});

export function precisionRadiusFor(level: string): number {
  return precisionRadius((level as "exact" | "neighborhood" | "city") ?? "city");
}

export default practice;
