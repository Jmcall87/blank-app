import { Hono } from "hono";
import { db } from "../db";
import { allActiveDots } from "../presence";

const mapRoutes = new Hono();

const PUBLIC = new Set(["silent", "guided", "sleep", "focus", "breathing", "mantra"]);

mapRoutes.get("/history", (c) => {
  const since = Date.now() - 24 * 3600_000;
  const rows = db
    .prepare(
      `SELECT approx_lat, approx_lng, session_type, started_at, duration_sec FROM sessions
       WHERE started_at > ? AND approx_lat IS NOT NULL AND approx_lng IS NOT NULL`
    )
    .all(since) as any[];
  const buckets: Record<number, any[]> = {};
  for (const r of rows) {
    if (!PUBLIC.has(r.session_type)) continue;
    const bucket = Math.floor((r.started_at - since) / 600000);
    (buckets[bucket] ??= []).push({ lat: r.approx_lat, lng: r.approx_lng, type: r.session_type });
  }
  return c.json({ since, bucketMs: 600000, buckets });
});

mapRoutes.get("/leaderboard", (c) => {
  const rows = db
    .prepare(
      `SELECT country, SUM(duration_sec)/60 AS minutes FROM sessions
       WHERE started_at > ? AND country IS NOT NULL GROUP BY country ORDER BY minutes DESC LIMIT 12`
    )
    .all(Date.now() - 7 * 86400_000) as any[];
  return c.json({ week: rows.filter((r) => r.minutes > 0).map((r) => ({ country: r.country, minutes: r.minutes })) });
});

mapRoutes.get("/summary", (c) => {
  const dots = allActiveDots();
  const byType: Record<string, number> = {};
  for (const d of dots) byType[d.type] = (byType[d.type] ?? 0) + 1;
  return c.json({
    liveCount: dots.length,
    demoSimulation: process.env.DEMO_PRESENCE !== "0",
    byType,
    dots: dots.slice(0, 500).map((d) => ({ id: d.id, lat: d.lat, lng: d.lng, type: d.type })),
  });
});

export default mapRoutes;
