# Pre-launch Audit Checklist

Work through every item before public web launch or store submission.

## Performance
- [ ] `npm run build && npm start`, run Lighthouse (mobile) against `/` and `/home`; target ≥ 85 across categories.
- [ ] The main JS bundle is ~1.4 MB minified (maplibre-gl dominates). If needed, lazy-load the map route via `React.lazy` so first paint doesn't pay for it.
- [ ] Verify service worker serves the app shell with network disabled (DevTools → Offline → reload `/`).

## Accessibility (WCAG AA)
- [ ] Contrast: body text is Mist `#E7E9F5` on Dusk `#0E1123` (≈ 13:1). Secondary text uses ≥ 60% opacity — spot-check any custom additions.
- [ ] Keyboard: tab through every page; all interactive elements have visible focus rings (`:focus-visible` global style).
- [ ] Screen reader: map page offers the "List view (accessible)" toggle rendering live counts as a table.
- [ ] Reduced motion: enable OS-level "reduce motion" — orbs, pulse layers, odometer transitions must go static. Verify on Home, Session, and Map.
- [ ] Session timer announces remaining time politely (`role="timer"`), breath pacer label is `aria-live="polite"`.

## Privacy & security
- [ ] Verify no raw coordinates leave the client: search server code for storage of `lat`/`lng` outside `jitterCoords` results (`server/routes/practice.ts`, `server/presence.ts`).
- [ ] Ghost Mode: toggle on, confirm circles see nothing AND `sessions` rows from the last hour are deleted (`PATCH /api/me` handler).
- [ ] Location revoke: turn off "Appear on the world map", confirm dots disappear within one tick (≤ 2 s) and history rows are gone.
- [ ] AI key encryption round-trip is unit-tested (`tests/core.test.ts`). Manually confirm `.data/presence.db` contains only ciphertext in `ai_provider_settings`.
- [ ] Confirm session cookies are HttpOnly + SameSite=Lax and auth guards cover `/api/sessions*`, `/api/circles*`, `/api/groups*`, `/api/admin*`, `/api/ai/*` (central list in `server/index.ts`).
- [ ] No secrets in the client bundle: `grep -r "sk-\|api_key" dist/assets/` returns nothing user-specific.

## Video moderation (required before App Store submission)
- [ ] Reporting and blocking UI present in room (`src/pages/VideoRoom.tsx`) and wired to real endpoints.
- [ ] Moderator role can remove participants / mute (implement via LiveKit RoomServiceClient, `docs/LIVEKIT.md`).
- [ ] Camera-off default verified; host-triggered shared breathing overlay visible to all participants.
- [ ] Apple review notes prepared explaining stranger-video safeguards.

## Content & licensing
- [ ] Every non-synthesized sound row has a filled `license` field; admin panel refuses blank attribution by defaulting to a warning string.
- [ ] Guided scripts and AI outputs reviewed for clinical/diagnostic language (must stay purely reflective).

## Native (Capacitor)
- [ ] Follow `native/README.md`: add iOS/Android platforms, test geolocation + mic permissions prompts, verify widget plugin plan.
