# LiveKit integration

The video room UI is complete except token issuance, which requires your own
LiveKit credentials.

## Setup

1. Create a free LiveKit Cloud project, or self-host `livekit/livekit-server`.
2. Set environment variables:
   - `VITE_LIVEKIT_URL` — `wss://...` URL from your project dashboard.
   - `LIVEKIT_API_KEY` / `LIVEKIT_API_SECRET` — server credentials for minting tokens.
3. Install the SDK on the server side:

```bash
npm install livekit-server-sdk
```

4. Replace the stub in `server/index.ts` at `/api/video/token`:

```ts
import { AccessToken } from "livekit-server-sdk";
import { userFromContext } from "./auth";

app.get("/api/video/token", async (c) => {
  const user = userFromContext(c);
  if (!user) return c.json({ error: "Sign in required" }, 401);
  const roomId = c.req.query("room") ?? "demo-room";
  const at = new AccessToken(process.env.LIVEKIT_API_KEY!, process.env.LIVEKIT_API_SECRET!, {
    identity: user.display_name ?? user.username,
  });
  at.addGrant({ roomJoin: true, room: roomId, canPublishData: true, canSubscribe: true });
  return c.json({ token: await at.toJwt() });
});
```

## Moderation

Use `RoomServiceClient` for moderator actions; wire them to the buttons in
`src/pages/VideoRoom.tsx` (report/block panel) before public release:

```ts
import { RoomServiceClient } from "livekit-server-sdk";
const svc = new RoomServiceClient(LIVEKIT_URL, API_KEY, API_SECRET);
await svc.removeParticipant(roomId, identity);
await svc.mutePublishedTrack(roomId, identity, trackSid, true);
```

Session types map to room conventions:
- **live-guided** — only host publishes audio; shared breathing overlay runs client-side.
- **silent-sit** — everyone muted; host starts a shared timer message over data channel.
- **discussion** — time-boxed, all participants may unmute.
