import { db } from "./db";
import { jitterCoords, hashSeed } from "./jitter";
import { DEMO_CITIES, randomType } from "./demoCities";

export function seedDemoHistory() {
  db.prepare(
    "INSERT OR IGNORE INTO users (id, username, display_name, show_on_map, created_at) VALUES ('demo', 'presence_sim', 'Simulated Community', 1, ?)"
  ).run(Date.now());
  const existing = db.prepare("SELECT COUNT(*) AS n FROM sessions WHERE synthetic = 1 AND started_at > ?").get(Date.now() - 23 * 3600_000) as any;
  if (existing.n > 50) return;
  const ins = db.prepare(
    `INSERT INTO sessions (id, user_id, started_at, ended_at, duration_sec, session_type, approx_lat, approx_lng, city, country, synthetic)
     VALUES (?, 'demo', ?, ?, ?, ?, ?, ?, ?, ?, 1)`
  );
  const since = Date.now() - 24 * 3600_000;
  let n = 0;
  for (let i = 0; i < 420; i++) {
    const city = DEMO_CITIES[hashSeed(`hist_${i}`) % DEMO_CITIES.length];
    const startedAt = since + Math.floor((i / 420) * 24 * 3600_000 + Math.random() * 600000);
    const durationSec = [300, 600, 900, 1200, 1800][hashSeed(`d_${i}`) % 5];
    const j = jitterCoords(city.lat, city.lng, `hist_j_${i}`, 6);
    ins.run(`hsim_${i}`, startedAt, startedAt + durationSec * 1000, durationSec, randomType(), j.lat, j.lng, city.city, city.country);
    n++;
  }
  console.log(`[presence] seeded ${n} synthetic history rows`);
}
