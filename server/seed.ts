import { db } from "./db";

export const SYNTH_SOUNDS = [
  { id: "bowl_low", title: "Tibetan Bowl — Low", category: "bowls", duration_sec: 600, tags: ["singing bowl", "warm"], synth: { kind: "bowl", baseFreq: 146, partials: 5 } },
  { id: "bowl_high", title: "Tibetan Bowl — High", category: "bowls", duration_sec: 600, tags: ["singing bowl", "bright"], synth: { kind: "bowl", baseFreq: 220, partials: 4 } },
  { id: "bell_soft", title: "Soft Bell", category: "bells", duration_sec: 60, tags: ["bell", "interval"], synth: { kind: "bell", baseFreq: 528, decay: 6 } },
  { id: "bell_wood", title: "Wood Bell", category: "bells", duration_sec: 60, tags: ["bell", "interval"], synth: { kind: "bell", baseFreq: 392, decay: 3.5 } },
  { id: "gong_deep", title: "Deep Gong", category: "gongs", duration_sec: 120, tags: ["gong", "opening"], synth: { kind: "gong", baseFreq: 96, decay: 14 } },
  { id: "rain_gentle", title: "Gentle Rain", category: "nature", duration_sec: 3600, tags: ["rain", "loop"], synth: { kind: "rain", intensity: 0.35 } },
  { id: "ocean_slow", title: "Slow Ocean", category: "nature", duration_sec: 3600, tags: ["waves", "loop"], synth: { kind: "ocean", period: 11 } },
  { id: "stream_forest", title: "Forest Stream", category: "nature", duration_sec: 3600, tags: ["water", "loop"], synth: { kind: "stream" } },
  { id: "drone_indigo", title: "Indigo Drone", category: "drones", duration_sec: 1800, tags: ["drone", "dark"], synth: { kind: "drone", freqs: [110, 164.81, 220] } },
  { id: "drone_dawn", title: "Dawn Chord", category: "drones", duration_sec: 1800, tags: ["drone", "warm"], synth: { kind: "drone", freqs: [130.81, 196, 261.63, 329.63] } },
  { id: "wind_high", title: "High Wind", category: "nature", duration_sec: 3600, tags: ["wind", "loop"], synth: { kind: "wind", intensity: 0.5 } },
  { id: "night_crickets", title: "Night Field", category: "nature", duration_sec: 3600, tags: ["night", "sleep"], synth: { kind: "crickets" } },
];

const SCRIPTS = [
  {
    id: "guided_arriving",
    title: "Arriving",
    category: "basics",
    teacher: "Presence",
    duration_sec: 300,
    tags: ["beginner", "breath"],
    script: `Find a comfortable seat. Let your hands rest. [pause 4] Soften your gaze or close your eyes. [pause 4] Take one slow breath in through the nose... and let it go. [pause 6] There is nowhere else you need to be right now. [pause 6] Feel the weight of your body being held. [pause 8] Breathe in... two... three... four. And out, even slower. [breathe 4-6 x3] Notice the small pause at the end of each exhale. Rest there. [pause 8] When you are ready, gently open your eyes.`,
  },
  {
    id: "guided_bodycalm",
    title: "A Calm Body",
    category: "body-scan",
    teacher: "Presence",
    duration_sec: 480,
    tags: ["body scan", "relaxation"],
    script: `Lie down or sit comfortably. [pause 4] We will travel slowly from head to toe. [pause 4] Bring attention to your forehead. Let it smooth. [pause 6] Your jaw. Teeth apart. [pause 6] Your shoulders. Let them fall. [pause 8] Chest soft as you breathe. [pause 8] Belly rising and falling on its own. [pause 8] Hips heavy. [pause 6] Legs long. [pause 6] Feet warm and still. [pause 8] Now feel the whole body breathing as one calm field. [breathe 4-6 x2] Nothing to fix. Nothing to reach. [pause 8] Slowly wiggle fingers and toes. Open your eyes when ready.`,
  },
  {
    id: "guided_sleep",
    title: "Drifting Off",
    category: "sleep",
    teacher: "Presence",
    duration_sec: 600,
    tags: ["sleep", "wind-down"],
    script: `Get comfortable under your covers. [pause 6] Breathe in quietly for four... hold for seven... out for eight. [breathe 4-7-8 x4] With each exhale, sink one layer deeper into rest. [pause 8] Imagine a slow, warm tide. It rises as you breathe in... falls away as you breathe out. [pause 10] Any thought that arrives is a boat passing on dark water. You are the shore. [pause 12] There is nothing left to do today. [pause 12] Follow the tide down. [fade]`,
  },
];

const PROGRAMS = [
  {
    slug: "beginners-mind",
    title: "Beginner's Mind",
    description: "A gentle 7-day introduction: breath, body, sound, and coming home.",
    length_days: 7,
    days: [
      { title: "Day 1 — Arriving", type: "guided", ref: "guided_arriving", minutes: 5 },
      { title: "Day 2 — The Breath Line", type: "breathing", pattern: "coherent", minutes: 6 },
      { title: "Day 3 — A Calm Body", type: "guided", ref: "guided_bodycalm", minutes: 8 },
      { title: "Day 4 — Listening", type: "silent", sound: "rain_gentle", minutes: 8 },
      { title: "Day 5 — Box of Quiet", type: "breathing", pattern: "box", minutes: 6 },
      { title: "Day 6 — One Long Exhale", type: "breathing", pattern: "478", minutes: 7 },
      { title: "Day 7 — Sitting Alone Together", type: "silent", sound: "bowl_low", minutes: 10 },
    ],
  },
  {
    slug: "better-sleep-14",
    title: "Better Sleep in Two Weeks",
    description: "Wind-down practices that chain into sleep sounds, one night at a time.",
    length_days: 14,
    days: [
      { title: "Night 1 — Drifting Off", type: "guided", ref: "guided_sleep", minutes: 10 },
      { title: "Night 2 — 4-7-8", type: "breathing", pattern: "478", minutes: 6 },
      { title: "Night 3 — Body Scan in Bed", type: "guided", ref: "guided_bodycalm", minutes: 8 },
      ...Array.from({ length: 11 }, (_, i) => ({
        title: `Night ${i + 4} — Wind Down`,
        type: i % 3 === 1 ? "guided" : i % 3 === 2 ? "breathing" : "silent",
        ref: i % 3 === 1 ? "guided_sleep" : undefined,
        pattern: i % 3 === 2 ? (i % 2 ? "478" : "box") : undefined,
        sound: i % 3 === 0 ? "night_crickets" : undefined,
        minutes: 8,
      })),
    ],
  },
];

export function runSeeds() {
  const soundCount = (db.prepare("SELECT COUNT(*) AS n FROM sounds").get() as any).n;
  if (soundCount === 0) {
    const ins = db.prepare(
      "INSERT OR IGNORE INTO sounds (id, title, category, duration_sec, tags_json, audio_url, source, license, synth_params_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const s of SYNTH_SOUNDS) {
      ins.run(s.id, s.title, s.category, s.duration_sec, JSON.stringify(s.tags), null, "synthesized", "CC0 (generated in-app)", JSON.stringify(s.synth));
    }
  }
  const guidedCount = (db.prepare("SELECT COUNT(*) AS n FROM guided_meditations").get() as any).n;
  if (guidedCount === 0) {
    const ins = db.prepare(
      "INSERT OR IGNORE INTO guided_meditations (id, title, category, teacher, duration_sec, audio_url, script_text, tags_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?)"
    );
    for (const g of SCRIPTS) {
      ins.run(g.id, g.title, g.category, g.teacher, g.duration_sec, null, g.script, JSON.stringify(g.tags));
    }
  }
  const progCount = (db.prepare("SELECT COUNT(*) AS n FROM programs").get() as any).n;
  if (progCount === 0) {
    const ins = db.prepare("INSERT OR IGNORE INTO programs (slug, title, description, length_days, days_json) VALUES (?, ?, ?, ?, ?)");
    for (const p of PROGRAMS) ins.run(p.slug, p.title, p.description, p.length_days, JSON.stringify(p.days));
  }
}
