import { WebSocketServer, type WebSocket } from "ws";
import type { Server } from "node:http";
import crypto from "node:crypto";
import { db } from "./db";
import { jitterCoords, inZone, precisionRadius, hashSeed } from "./jitter";
import { DEMO_CITIES, randomType, type SessionType } from "./demoCities";

const TICK_MS = 2000;
const GLOBAL_JITTER_KM = 10;

interface ClientState {
  ws: WebSocket;
  userId: string;
  displayName: string;
  sessionType: SessionType | null;
  startedAt: number | null;
  approx: { lat: number; lng: number; city?: string; country?: string } | null;
  strangerOptIn: boolean;
  pairedWith: string | null;
}

export interface PresenceHub {
  broadcastCount(): void;
  demoEnabled: boolean;
}

const clients = new Set<ClientState>();
const wss = new WebSocketServer({ noServer: true });

function parseCookie(header: string | undefined, name: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const [k, ...v] = part.trim().split("=");
    if (k === name) return decodeURIComponent(v.join("="));
  }
  return undefined;
}

export function attachPresence(server: Server): PresenceHub {
  server.on("upgrade", (req, socket, head) => {
    const url = new URL(req.url || "/", "http://localhost");
    if (url.pathname !== "/ws") return socket.destroy();
    const token = parseCookie(req.headers.cookie, "presence_token");
    let user: any = null;
    if (token) {
      user = db
        .prepare(
          `SELECT u.id, u.display_name, u.username FROM auth_sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ? AND s.expires_at > ?`
        )
        .get(token, Date.now());
    }
    wss.handleUpgrade(req, socket, head, (ws) => {
      const state: ClientState = {
        ws,
        userId: user?.id ?? `anon_${crypto.randomUUID().slice(0, 8)}`,
        displayName: user?.display_name || user?.username || "Guest",
        sessionType: null,
        startedAt: null,
        approx: null,
        strangerOptIn: false,
        pairedWith: null,
      };
      clients.add(state);
      ws.on("message", (raw) => handleClientMessage(state, safeParse(raw)));
      ws.on("close", () => {
        unpair(state);
        clients.delete(state);
      });
      ws.on("error", () => {
        unpair(state);
        clients.delete(state);
      });
      sendTo(state, { type: "hello", authenticated: !!user, userId: state.userId });
    });
  });

  setInterval(tick, TICK_MS);
  if (process.env.DEMO_PRESENCE !== "0") startDemoSimulation();

  return {
    demoEnabled: process.env.DEMO_PRESENCE !== "0",
    broadcastCount() {},
  };
}

function safeParse(raw: unknown): any {
  try {
    return JSON.parse(String(raw));
  } catch {
    return {};
  }
}

function sendTo(state: ClientState, payload: any) {
  if (state.ws.readyState === 1) state.ws.send(JSON.stringify(payload));
}

function broadcast(payload: any) {
  const msg = JSON.stringify(payload);
  for (const c of clients) if (c.ws.readyState === 1) c.ws.send(msg);
}

function handleClientMessage(state: ClientState, msg: any) {
  switch (msg.type) {
    case "start": {
      state.sessionType = validType(msg.sessionType) ?? "silent";
      state.startedAt = Date.now();
      state.approx = null;
      if (msg.coords && Number.isFinite(msg.coords.lat) && Number.isFinite(msg.coords.lng) && !isGhost(state.userId)) {
        const j = jitterCoords(Number(msg.coords.lat), Number(msg.coords.lng), `${state.userId}:${state.startedAt}`, GLOBAL_JITTER_KM);
        if (!inAnyPrivacyZone(state.userId, j.lat, j.lng)) {
          state.approx = { ...j };
          enrichCity(state, j);
        }
      }
      break;
    }
    case "heartbeat":
      if (msg.coords?.lat != null && state.approx && !isGhost(state.userId)) {
        const j = jitterCoords(Number(msg.coords.lat), Number(msg.coords.lng), `${state.userId}:${state.startedAt}`, GLOBAL_JITTER_KM);
        if (!inAnyPrivacyZone(state.userId, j.lat, j.lng)) state.approx = { ...j };
      }
      break;
    case "end":
      endSession(state);
      break;
    case "stranger_opt_in":
      state.strangerOptIn = true;
      tryPairStranger();
      break;
    case "stranger_cancel":
      unpair(state);
      state.strangerOptIn = false;
      break;
  }
}

function validType(v: any): SessionType | null {
  return ["silent", "guided", "sleep", "focus", "breathing", "mantra"].includes(v) ? v : null;
}

function isGhost(userId: string): boolean {
  const row = db.prepare("SELECT ghost_mode, show_on_map FROM users WHERE id = ?").get(userId) as any;
  return !row || row.ghost_mode === 1 || row.show_on_map !== 1;
}

function inAnyPrivacyZone(userId: string, lat: number, lng: number): boolean {
  const zones = db.prepare("SELECT center_lat, center_lng, radius_m FROM privacy_zones WHERE user_id = ?").all(userId) as any[];
  return zones.some((z) => inZone(lat, lng, z));
}

const geoCache = new Map<string, string>();
function enrichCity(_state: ClientState, _coords: { lat: number; lng: number }) {
  // City labels are resolved lazily by the client from reverse-geocode of its own
  // location at session start and sent with 'start'; the hub never stores raw coords.
}

let lastCirclePayload = "";
function tick() {
  const dots = activeDots();
  broadcast({ type: "snapshot", count: dots.length + syntheticDots.length, ts: Date.now(), mine: [...clients].map((c) => c.userId) });

  const circlePayload = buildCirclesPayload();
  if (circlePayload) {
    const str = JSON.stringify(circlePayload);
    if (str !== lastCirclePayload) {
      lastCirclePayload = str;
      broadcast(circlePayload);
    }
  }
}

function activeDots() {
  const dots: { id: string; lat: number; lng: number; type: SessionType }[] = [];
  for (const c of clients) {
    if (!c.approx || !c.sessionType) continue;
    dots.push({
      id: crypto.createHash("sha256").update(c.userId).digest("hex").slice(0, 12),
      lat: c.approx.lat,
      lng: c.approx.lng,
      type: c.sessionType,
    });
  }
  return dots;
}

function buildCirclesPayload() {
  if (clients.size === 0) return null;
  const myIds = new Map([...clients].map((c) => [c.userId, c] as const));
  const out: Record<string, any[]> = {};
  const seenCircles = new Set<string>();
  for (const c of clients) {
    const memberships = db
      .prepare(
        `SELECT cm.circle_id, cm.precision_level FROM circle_members cm WHERE cm.user_id = ?`
      )
      .all(c.userId) as any[];
    for (const m of memberships) {
      seenCircles.add(m.circle_id);
      if (!out[m.circle_id]) out[m.circle_id] = [];
    }
  }
  for (const circleId of seenCircles) {
    const members = db
      .prepare(`SELECT u.id, COALESCE(u.display_name, u.username) AS name FROM circle_members cm JOIN users u ON u.id = cm.user_id WHERE cm.circle_id = ?`)
      .all(circleId) as any[];
    for (const mem of members) {
      const precision = (
        db.prepare(`SELECT precision_level FROM circle_members WHERE circle_id = ? AND user_id = ?`).get(circleId, mem.id) as any
      )?.precision_level ?? "city";
      const live = myIds.get(mem.id);
      let loc: any = null;
      if (live?.approx) loc = { lat: live.approx.lat, lng: live.approx.lng, live: true, type: live.sessionType };
      else {
        const last = db
          .prepare(`SELECT approx_lat, approx_lng, started_at FROM sessions WHERE user_id = ? AND approx_lat IS NOT NULL ORDER BY started_at DESC LIMIT 1`)
          .get(mem.id) as any;
        if (last && Date.now() - last.started_at < 3600_000)
          loc = { lat: last.approx_lat, lng: last.approx_lng, live: false };
      }
      if (loc && precision !== "exact" && !loc.live) {
        const r = precisionRadius(precision);
        const j = jitterCoords(loc.lat, loc.lng, `${circleId}:${mem.id}:circle`, r);
        loc = { ...loc, ...j };
      } else if (loc && precision !== "exact" && loc.live) {
        const r = precisionRadius(precision);
        const j = jitterCoords(loc.lat, loc.lng, `${circleId}:${mem.id}:circle`, r);
        loc = { ...loc, ...j };
      }
      out[circleId].push({
        userId: mem.id,
        name: isGhost(mem.id) ? null : mem.name,
        hiddenGhost: isGhost(mem.id),
        loc: loc && !isGhost(mem.id) ? loc : null,
      });
    }
  }
  return { type: "circles", circles: out };
}

function endSession(state: ClientState) {
  unpair(state);
  state.sessionType = null;
  state.approx = null;
  state.strangerOptIn = false;
}

const strangerQueue = new Set<ClientState>();
function tryPairStranger() {
  const waiting = [...strangerQueue].filter((s) => s.ws.readyState === 1 && !s.pairedWith);
  if (waiting.length < 2) return;
  const [a, b] = waiting;
  strangerQueue.delete(a);
  strangerQueue.delete(b);
  a.pairedWith = b.userId;
  b.pairedWith = a.userId;
  const startAt = Date.now() + 8000;
  sendTo(a, { type: "paired", partnerId: b.userId.slice(0, 6), startAt });
  sendTo(b, { type: "paired", partnerId: a.userId.slice(0, 6), startAt });
}
function unpair(state: ClientState) {
  strangerQueue.delete(state);
  if (state.pairedWith) {
    const partner = [...clients].find((c) => c.userId === state.pairedWith);
    if (partner) {
      partner.pairedWith = null;
      sendTo(partner, { type: "partner_left" });
    }
    state.pairedWith = null;
  }
}

// ---- Simulated global presence (clearly labeled in the UI when enabled) ----

interface SyntheticDot {
  id: string;
  cityIdx: number;
  offsetLat: number;
  offsetLng: number;
  type: SessionType;
  activeUntil: number;
  nextStart: number;
}

const syntheticDots: SyntheticDot[] = [];

function seedSynthetic() {
  if (syntheticDots.length > 0) return;
  const now = Date.now();
  for (let i = 0; i < 34; i++) {
    const h = hashSeed(`synth_${i}`);
    syntheticDots.push({
      id: `sim${i.toString(36).padStart(2, "0")}`,
      cityIdx: h % DEMO_CITIES.length,
      offsetLat: (((h >>> 5) % 100) / 100 - 0.5) * 0.18,
      offsetLng: (((h >>> 9) % 100) / 100 - 0.5) * 0.18,
      type: randomType(),
      activeUntil: now - Math.floor(Math.random() * 1200000),
      nextStart: now + Math.floor(Math.random() * 60000),
    });
  }
}

function startDemoSimulation() {
  seedSynthetic();
  setInterval(stepSynthetic, TICK_MS);
}

function stepSynthetic() {
  const now = Date.now();
  for (const d of syntheticDots) {
    if (d.activeUntil < now && d.nextStart <= now) {
      d.type = randomType();
      d.activeUntil = now + 240000 + Math.random() * 1800000;
      d.nextStart = Infinity;
      const h = hashSeed(d.id + now.toString(36));
      d.offsetLat = ((h % 100) / 100 - 0.5) * 0.16;
      d.offsetLng = (((h >>> 7) % 100) / 100 - 0.5) * 0.16;
    }
  }
}

export function currentSyntheticDots(): { id: string; lat: number; lng: number; type: SessionType; synthetic: true }[] {
  const now = Date.now();
  return syntheticDots
    .filter((d) => d.activeUntil > now)
    .map((d) => {
      const city = DEMO_CITIES[d.cityIdx];
      return {
        id: d.id,
        lat: +(city.lat + d.offsetLat).toFixed(4),
        lng: +(city.lng + d.offsetLng).toFixed(4),
        type: d.type,
        synthetic: true as const,
      };
    });
}

export function allActiveDots() {
  return [...activeDots(), ...currentSyntheticDots()];
}
