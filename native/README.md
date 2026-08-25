# Capacitor packaging

The web app is the product; Capacitor wraps it for iOS/Android. These steps need
Android Studio (any OS) or Xcode (macOS) — not runnable inside this sandbox.

```bash
npm install @capacitor/core @capacitor/cli @capacitor/geolocation @capacitor/haptics @capacitor/push-notifications
npx cap init "Presence" com.presence.app --web-dir=dist
npm run build
npx cap add android && npx cap add ios
npx cap sync
npx cap open android   # signed AAB via Build > Generate Signed Bundle ($25 one-time Play fee)
npx cap open ios       # archive + upload via Xcode ($99/yr Apple Developer Program)
```

Plugin notes:

- **Geolocation**: `@capacitor/geolocation` replaces `navigator.geolocation`
  behind the same `useGeolocation` hook interface.
- **Haptics**: `@capacitor/haptics` enables the haptic-only pacing option for
  deaf/HoH users — fire `HapticsImpact({style: ImpactStyle.Light})` at each
  breath-phase boundary in `BreathPacer`.
- **Push notifications**: schedule gentle daily sit reminders tied to habit-stack
  triggers; require explicit opt-in per store policy.
- **Home-screen widget** (streak + one-tap start): use a native widget extension;
  deep-link to `presence://session` handled via App Links / Universal Links.
- Point the app at your deployed API URL (set `server.url` in capacitor config
  or proxy through the native shell).

Budget extra App Store review time for the video feature's moderation
requirements (see docs/AUDIT.md).
