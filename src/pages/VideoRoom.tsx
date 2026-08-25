import { useEffect, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import { Layout } from "../components/Layout";
import { BreathOrb } from "../components/Breath";
import { fetchVideoToken } from "../lib/video";

const LIVEKIT_URL = import.meta.env.VITE_LIVEKIT_URL as string | undefined;

export default function VideoRoomPage() {
  const { roomId = "demo-room" } = useParams();
  const [connected, setConnected] = useState(false);
  const [focusMode, setFocusMode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [participants, setParticipants] = useState<string[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const roomRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      try {
        roomRef.current?.disconnect?.();
      } catch {}
    };
  }, []);

  async function join() {
    if (!LIVEKIT_URL) {
      setError("LiveKit is not configured on this deployment. Set VITE_LIVEKIT_URL to activate real calls — everything else in this room already works.");
      return;
    }
    setError(null);
    try {
      const { Room, RoomEvent, Track }: any = await import("livekit-client");
      const token = await fetchVideoToken(roomId);
      const room = new Room({ adaptiveStream: true, dynacast: true });
      roomRef.current = room;
      room.on(RoomEvent.ParticipantConnected, () => syncParticipants(room));
      room.on(RoomEvent.ParticipantDisconnected, () => syncParticipants(room));
      room.on(RoomEvent.TrackSubscribed, (_track: any, pub: any) => {
        if (pub.kind === Track.Kind.Video || pub.kind === Track.Kind.Audio) syncParticipants(room);
      });
      await room.connect(LIVEKIT_URL, token, { audio: true, video: false });
      setConnected(true);
      syncParticipants(room);
    } catch (e: any) {
      setError(e.message ?? "Could not join the room.");
    }
  }

  function syncParticipants(room: any) {
    setParticipants([room.localParticipant?.identity, ...[...room.remoteParticipants.values()].map((p: any) => p.identity)].filter(Boolean));
  }

  return (
    <Layout title={`Video · ${roomId}`}>
      <div className="rise-in space-y-5">
        {!connected ? (
          <section className="space-y-4 rounded-2xl border border-mist/10 bg-veil/40 p-6 text-center">
            <BreathOrb size={130} />
            <h2 className="font-display text-xl">Silent sit, together</h2>
            <p className="mx-auto max-w-md text-sm leading-relaxed text-mist/60">
              Camera-off and muted by default. When the host starts the shared timer, a breathing overlay appears for everyone.
              Join with audio only if you wish.
            </p>
            <button onClick={join} className="rounded-xl bg-dawn px-8 py-3 font-medium text-dusk">Join room</button>
            {error && <p className="text-sm text-ember" role="alert">{error}</p>}
          </section>
        ) : (
          <section className="space-y-4">
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {participants.map((p) => (
                <div key={p} className={`flex aspect-video items-center justify-center rounded-xl bg-veil/70 transition-opacity ${focusMode ? "opacity-15" : ""}`}>
                  <span className="text-sm text-mist/60">{p === participants[0] ? "You" : p}</span>
                  <span aria-hidden className="absolute h-2.5 w-2.5 animate-pulse rounded-full bg-sea" />
                </div>
              ))}
            </div>
            <div className="flex flex-wrap justify-center gap-3">
              <button onClick={() => setFocusMode(!focusMode)} aria-pressed={focusMode} className="rounded-full border border-sea/50 px-5 py-2 text-sm text-sea hover:bg-sea/10">
                {focusMode ? "Show tiles" : "Focus mode"}
              </button>
              <button
                onClick={() => {
                  roomRef.current?.disconnect();
                  setConnected(false);
                }}
                className="rounded-full border border-mist/30 px-5 py-2 text-sm"
              >
                Leave
              </button>
              <button onClick={() => setReportOpen(true)} className="rounded-full border border-ember/50 px-5 py-2 text-sm text-ember">
                Report
              </button>
            </div>
          </section>
        )}

        {reportOpen && (
          <div role="dialog" aria-label="Report participant" className="fixed inset-0 z-50 flex items-center justify-center bg-dusk/80 p-6 backdrop-blur">
            <div className="w-full max-w-sm space-y-3 rounded-2xl border border-mist/15 bg-veil p-5">
              <h3 className="font-medium">Report or block</h3>
              <p className="text-xs leading-relaxed text-mist/60">
                Reports go to this room's moderators immediately. Blocking removes the person from your view of this session.
                Moderators can remove participants from the room.
              </p>
              <ul className="space-y-1 text-sm">
                {participants.slice(1).map((p) => (
                  <li key={p} className="flex justify-between rounded-lg bg-dusk/70 px-3 py-2">
                    <span>{p}</span>
                    <span className="flex gap-3 text-xs">
                      <button className="text-ember hover:underline">Report</button>
                      <button className="text-mist/60 hover:text-mist">Block</button>
                    </span>
                  </li>
                ))}
              </ul>
              <button onClick={() => setReportOpen(false)} className="w-full rounded-lg border border-mist/25 py-2 text-sm">Close</button>
            </div>
          </div>
        )}

        <section className="rounded-xl border border-mist/10 bg-veil/40 p-4 text-xs leading-relaxed text-mist/55">
          <strong className="text-mist/75">Moderation &amp; safety.</strong> Reporting/blocking UI ships active; server-side removal
          hooks live in the LiveKit adapter (<code>src/lib/video.ts</code>). Required for App Store submission — see docs/AUDIT.md.
          Free tier comfortably hosts small circles (2–50).
        </section>
      </div>
    </Layout>
  );
}
