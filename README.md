# Presence

At any moment, someone somewhere in the world is meditating. Presence pairs a
best-in-class solo practice (timer, breathing patterns, sound library, journal)
with a live, privacy-safe view of a global community — circles, scheduled
sessions, group sits, and a bring-your-own-key AI layer.

## Run it

```bash
npm install
npm run dev        # API on :8787 + web app on :5173
```

Open http://localhost:5173. No accounts, no keys, no setup required — the
backend is an embedded Node server with SQLite, and the starter sound library
is synthesized in-browser with Web Audio (license-clean and offline-capable).

Production build:

```bash
npm run build      # bundles to dist/, served by the same Node server
npm start          # single process serves API + static app on :8787
```

## Test

```bash
npm test           # unit tests (privacy jitter, crypto, auth hashing)
node tests/smoke.mjs   # end-to-end API suite (run while server is up)
node tests/ws-test.mjs # realtime presence hub check
```

## What's inside

| Area | Details |
|---|---|
| Solo practice | 1–120 min timer with interval bells, breathing pattern library (box / 4-7-8 / coherent / Wim Hof-style), guided scripts narrated via Web Speech with voice selection, body scan, sleep mode with audio fade-out, focus resets, mantra repetition, habit stacking |
| Sound library | ~12 Web Audio–synthesized sounds (bowls, bells, gong, rain, ocean, stream, wind, crickets, drones). Admin panel ingests real recordings with mandatory license attribution (`scripts/ingest-audio.mjs` seeds from Internet Archive CC0 items) |
| Analytics | Streaks, weekly bars, GitHub-style consistency heatmap, mood trend, rule-based + AI recommendations |
| World map | MapLibre dark basemap, anonymous dots jittered 5–10 km **server-side**, day/night terminator computed from real solar position, session-type colors + filters, density heatmap view, 24-hour replay slider, country leaderboard, accessible text/table view, "meditate with a stranger" opt-in pairing |
| Community | Invite-code circles with per-member precision (exact/neighborhood/city), one-tap Ghost Mode that deletes recent location data, kudos feed, weekly leaderboard, public/private groups with chat, scheduled sessions with RSVP |
| Privacy zones | Home/work areas where dots are never broadcast or stored |
| AI layer | Any provider key (Anthropic/OpenAI/Gemini/custom OpenAI-compatible) encrypted AES-256-GCM server-side; recommendations, gentle journal reflections, guided-script drafting. Everything degrades gracefully without a key |
| Video | LiveKit scaffold: room UI, audio-only default, shared breathing overlay, focus mode, reporting/blocking/moderation UI. Activates with `VITE_LIVEKIT_URL` (+ see `docs/LIVEKIT.md`) |
| PWA | Installable manifest, service worker caching the shell, IndexedDB outbox syncs sessions recorded offline |

## Safety model

- Raw precise coordinates are discarded immediately; only jittered approximations
  are ever stored or broadcast.
- Location sharing is opt-in per user, revocable instantly, and revocation deletes.
- No DMs or directions anywhere near the map views.
- All third-party/AI keys live encrypted server-side; plaintext never returns to any client.
- Reduced-motion preferences disable every animation; the map has a non-visual alternative.

See `docs/AUDIT.md` for the pre-launch checklist and `native/README.md` for
Capacitor packaging steps.
