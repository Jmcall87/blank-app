# Presence — Meditation App Build Plan

## Goal

Build "Presence" per the master spec: solo meditation practice (timer, breathing pacers, sound library, journal), privacy-safe global presence map, circles/groups, provider-agnostic AI layer — plus scaffolds for video sessions, marketing site polish, and Capacitor packaging. Every phase boundary must leave a runnable, demoable app.

## Resolved Decisions (user-confirmed)

| Decision | Choice |
|---|---|
| Scope | Phases 1–5 fully functional; Phases 6–9 scaffolded; audit phase = documented checklist |
| Backend | **Embedded Node + SQLite** server in-repo (`server/`): Hono (or Express) REST API + WebSocket realtime presence + scrypt-hashed username/password auth with HTTP-only session cookies. Zero external accounts, zero manual setup. Single `npm run dev` starts API + Vite dev server together |
| Map | **MapLibre GL JS** with tokenless tiles (OpenFreeMap / CARTO dark). Near drop-in swap to Mapbox later if a token is supplied |
| Video | **LiveKit** (`@livekit/components-react`) — feature-flagged scaffold; activates when `VITE_LIVEKIT_URL` is provided |
| Sounds | **Web Audio synthesized core** (~10–12 sounds: bowls, bells, rain, ocean, drones — license-free, offline-capable) + build-time ingest script fetching ~8–10 verified CC0/public-domain recordings from Internet Archive (network permitting), attribution stored per sound |
| Language/Layout | TypeScript, Vite + React at repo root; **delete** Streamlit boilerplate (`streamlit_app.py`, `requirements.txt`, template README badge content) |

## Derived Design Decisions (no user input needed)

- **AI keys**: encrypted server-side with AES-256-GCM; master secret auto-generated into `.data/` on first server start. Plaintext never returned to client. `getAICompletion()` server route fans out to Anthropic/OpenAI/Google/OpenAI-compatible adapters based on stored `ai_provider_settings`.
- **TTS**: browser **Web Speech API** as the zero-key default narrator (enables multi-voice teacher selection via available system voices); ElevenLabs adapter stubbed in AI settings.
- **Privacy enforcement is server-side**: coordinate jitter (~5–10 km deterministic-per-session), circle precision levels (exact/neighborhood/city), Ghost Mode, and privacy zones are all applied in the Node server before broadcast. Raw coordinates never appear in any API response to other users.
- **Realtime**: single-process WebSocket hub broadcasting presence deltas + live global counter; SSE fallback.
- **Offline/PWA**: `vite-plugin-pwa`; app shell + routes cached; sessions/journal entries queued in IndexedDB, synced on reconnect. Synthesized sounds need no network by nature.
- **Enrichment APIs** (Sunrise-Sunset, Open-Meteo, WorldTimeAPI, Quotable): optional, individually failure-tolerant, wrapped in try/catch with silent degradation.
- **Reduced motion**: all breathing/pulse animations gated behind `prefers-reduced-motion` via a shared hook; keyboard navigable, visible focus rings throughout.

## Task List (build in this order)

### Phase 1 — Foundation
1. Remove Streamlit files; scaffold Vite + React + TS at root; Tailwind v4 config with the design tokens (Deep Dusk `#0E1123`, Indigo Veil `#1B2044`, Dawn Amber `#F2A65A`, Ember Coral `#E8785A`, Sea Glass `#6FD8C7`, Mist `#E7E9F5`).
2. `server/`: Hono app, better-sqlite3 (or node:sqlite), migrations creating all tables from spec §3 (users, sessions, sounds, guided_meditations, circles, circle_members, kudos, scheduled_sessions, scheduled_session_participants, privacy_zones, groups, journal_entries, ai_provider_settings) with RLS-equivalent ownership checks in route handlers.
3. Auth: register/login/logout routes, scrypt password hashing, session cookie middleware; guest identity for demo mode.
4. Shared `useBreath` hook (4s-in/6s-out cadence) powering all pulsing elements.

### Phase 2 — Solo Core
5. Timer (1–120 min, interval bells), full-screen minimal session view with breathing-circle animation.
6. Breathing pattern library: box 4-4-4-4, 4-7-8, coherent 5.5s, Wim Hof rounds — each with its own animated pacer.
7. Sound engine: Web Audio synthesis module (bells w/ realistic decay, bowls, rain/ocean/drones); sound library UI backed by `sounds` table; admin upload panel stub (route + form writing to table).
8. Session persistence: end-of-session save, streak/minutes analytics, post-session mood rating + adaptive recommendation.
9. Journal: private entries linked to sessions; mood tag.
10. Special modes: sleep mode (near-black UI, audio fade-out instead of bell), body scan (body-outline highlight sequence), focus resets (5–15 min), habit-stack triggers, mantra mode (repeated phrase over ambience).
11. PWA: manifest + service worker; IndexedDB offline queue for sessions/journal.

### Phase 3 — Global Presence Map
12. Server: presence WebSocket hub; opt-in `show_on_map` flag; server-side jitter; live global counter endpoint.
13. MapLibre map: dark styled basemap, jittered pulsing dots on shared breath cadence, odometer counter, day/night terminator (computed solar position), session-type color coding + legend/filter toggle, density heatmap toggle, accessibility text/table view alternative, no DM/directions affordances anywhere.

### Phase 4 — Circles & Groups
14. Circles: create/join via invite code, per-member precision level, one-tap Ghost Mode, instant revoke (deletes location records, not just hides).
15. Scheduled sessions (non-video): creation, RSVP, live feed, single-tap kudos, opt-in circle streak leaderboard.
16. Public/private groups: theme communities, moderator roles, discovery page.

### Phase 5 — AI Layer
17. Settings screen: pick provider, paste API key → sent once over POST, AES-GCM encrypted at rest, never read back to client.
18. `getAICompletion()` server abstraction + provider adapters (Anthropic, OpenAI, Google, custom OpenAI-compatible endpoint URL).
19. First feature wired through it: personalized session recommendations from history/ratings; journal reflection (reflective, non-clinical prompt design).

### Phase 6 — Video Scaffold (feature-flagged)
20. LiveKit room UI shell: camera-off/audio-only default, host-triggered synced breathing overlay + shared timer, focus mode (dim video tiles), session types (live-guided / silent-sit / discussion), reporting & blocking buttons + moderator tools visible in-room (present even before LiveKit connects).

### Phase 7 — AI Scripts + Enrichment Scaffold
21. Guided-script generation UI → saved to `guided_meditations.script_text` → narrated via Web Speech API with voice picker.
22. Enrichment touches: sunrise-session prompt, weather-aware ambience suggestion, end-of-session quote — each independently degradable.

### Phase 8 — Marketing Site Section
23. Landing route using same codebase/tokens: hero orb on shared breath cadence, scroll-driven Breath Line spine, day-cycle color shift. Self-hosted font(s); no external asset dependencies required.

### Phase 9 — Capacitor Scaffold
24. Capacitor config + plugin wiring notes (geolocation, push, haptics, widget intent) documented in `native/README.md`. No native builds performed (no Android SDK/Xcode in sandbox).

### Phase 10 — Audit Checklist
25. Write `docs/AUDIT.md`: Lighthouse ≥85 mobile steps, WCAG AA contrast checks, encrypted-key verification procedure, reduced-motion verification, video moderation checklist for store submission.

## Validation

- `npm run build` passes with no TS errors; `npm run test` (add Vitest smoke tests for: jitter function never outputs raw coords, precision-level truncation, auth guards, AI key encryption round-trip).
- Manual run-through: register → complete timed session with sound → see streak update → enable map presence → observe own dot + counter → create circle + invite code → save AI key (encrypted in DB file) → get recommendation.
- Offline check: load app, kill server, timer + journal still function; queued items sync on reconnect.

## Risks / Notes

- Internet Archive fetches may fail in sandbox → synthesis-only library remains fully functional (accepted fallback).
- WebSocket presence assumes single server process (fine for this scope; document horizontal-scale caveat).
- SQLite file lives in gitignored `.data/`.
- No real native builds or store submission possible here — explicitly deferred with instructions.

## Explicitly Out of Scope

Actual iOS/Android store builds; LiveKit cloud account provisioning; Freesound/BBC keyed ingestion (panel exists, keys later); ElevenLabs/Google TTS live calls (adapter stubs only); pushing to any hosting provider.
