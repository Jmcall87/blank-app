export interface VideoTokenResponse {
  token?: string;
  error?: string;
}

export async function fetchVideoToken(roomId: string): Promise<string> {
  const res = await fetch(`/api/video/token?room=${encodeURIComponent(roomId)}`);
  const data: VideoTokenResponse = await res.json().catch(() => ({}));
  if (!res.ok || !data.token) {
    throw new Error(data.error ?? "Token endpoint unavailable");
  }
  return data.token;
}

// Moderation actions are intentionally stubs until LiveKit credentials exist.
// Wire them with livekit-server-sdk's RoomServiceClient per docs/LIVEKIT.md
// BEFORE any public or App Store release.

export async function removeParticipant(_roomId: string, _identity: string): Promise<void> {
  throw new Error("Moderator removal requires LiveKit server credentials");
}

export async function muteParticipant(_roomId: string, _identity: string): Promise<void> {
  throw new Error("Moderator mute requires LiveKit server credentials");
}
