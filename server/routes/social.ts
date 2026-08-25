import crypto from "node:crypto";
import { Hono } from "hono";
import { db, newId } from "../db";
import { requireAuth, currentUser, type UserRow } from "../auth";

const social = new Hono();

// ---------- Privacy zones ----------
social.get("/zones", (c) => {
  const rows = db.prepare("SELECT id, center_lat, center_lng, radius_m, created_at FROM privacy_zones WHERE user_id = ?").all(currentUser(c).id) as any[];
  return c.json({ zones: rows.map((z) => ({ id: z.id, centerLat: z.center_lat, centerLng: z.center_lng, radiusM: z.radius_m })) });
});

social.post("/zones", async (c) => {
  const u = currentUser(c) as UserRow;
  const b = await c.req.json().catch(() => ({}));
  const lat = Number(b.centerLat);
  const lng = Number(b.centerLng);
  const radius = Math.max(50, Math.min(50000, Math.round(Number(b.radiusM) || 1000)));
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return c.json({ error: "Invalid coordinates" }, 400);
  const id = newId("pz");
  db.prepare("INSERT INTO privacy_zones (id, user_id, center_lat, center_lng, radius_m, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(id, u.id, lat, lng, radius, Date.now());
  return c.json({ ok: true, id });
});

social.delete("/zones/:id", (c) => {
  db.prepare("DELETE FROM privacy_zones WHERE id = ? AND user_id = ?").run(String(c.req.param("id")), currentUser(c).id);
  return c.json({ ok: true });
});

// ---------- Circles ----------
function circleRole(circleId: string, userId: string): string | null {
  const row = db.prepare("SELECT role FROM circle_members WHERE circle_id = ? AND user_id = ?").get(circleId, userId) as any;
  return row?.role ?? null;
}

function inviteCode(): string {
  return crypto.randomBytes(4).toString("hex");
}

social.post("/circles", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 48);
  if (!name) return c.json({ error: "Name required" }, 400);
  const id = newId("c");
  const code = inviteCode();
  db.prepare("INSERT INTO circles (id, name, invite_code, created_by, created_at) VALUES (?, ?, ?, ?, ?)").run(id, name, code, u.id, Date.now());
  db.prepare("INSERT INTO circle_members (circle_id, user_id, role) VALUES (?, ?, 'owner')").run(id, u.id);
  return c.json({ ok: true, id, inviteCode: code });
});

social.post("/circles/join", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const code = String(body.inviteCode || "").trim();
  const circle = db.prepare("SELECT * FROM circles WHERE invite_code = ?").get(code) as any;
  if (!circle) return c.json({ error: "Invite code not found" }, 404);
  db.prepare("INSERT OR IGNORE INTO circle_members (circle_id, user_id, role) VALUES (?, ?, 'member')").run(circle.id, u.id);
  return c.json({ ok: true, id: circle.id, name: circle.name });
});

social.get("/circles", (c) => {
  const u = currentUser(c) as UserRow;
  const rows = db
    .prepare(
      `SELECT ci.*, cm.role, cm.precision_level FROM circles ci JOIN circle_members cm ON cm.circle_id = ci.id WHERE cm.user_id = ? ORDER BY ci.created_at`
    )
    .all(u.id) as any[];
  return c.json({
    circles: rows.map((r) => ({
      id: r.id,
      name: r.name,
      inviteCode: r.role === "owner" ? r.invite_code : null,
      role: r.role,
      precisionLevel: r.precision_level,
    })),
  });
});

social.post("/circles/:id/precision", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const level = ["exact", "neighborhood", "city"].includes(body.precisionLevel) ? body.precisionLevel : "city";
  db.prepare("UPDATE circle_members SET precision_level = ? WHERE circle_id = ? AND user_id = ?").run(level, String(c.req.param("id")), u.id);
  return c.json({ ok: true });
});

social.delete("/circles/:id/leave", (c) => {
  const u = currentUser(c) as UserRow;
  const id = String(c.req.param("id"));
  db.prepare("DELETE FROM circle_members WHERE circle_id = ? AND user_id = ?").run(id, u.id);
  const count = (db.prepare("SELECT COUNT(*) AS n FROM circle_members WHERE circle_id = ?").get(id) as any).n;
  if (count === 0) db.prepare("DELETE FROM circles WHERE id = ?").run(id);
  return c.json({ ok: true });
});

social.get("/circles/:id/feed", (c) => {
  const u = currentUser(c) as UserRow;
  const circleId = String(c.req.param("id"));
  if (!circleRole(circleId, u.id)) return c.json({ error: "Not a member" }, 403);
  const rows = db
    .prepare(
      `SELECT s.id, s.user_id, COALESCE(us.display_name, us.username) AS member_name, s.started_at, s.duration_sec, s.session_type, s.mood
       FROM sessions s
       JOIN circle_members cm ON cm.circle_id = ?
       JOIN users us ON us.id = s.user_id AND us.id = cm.user_id
       WHERE s.started_at > ? AND (us.ghost_mode = 0 OR s.user_id = ?)
       ORDER BY s.started_at DESC LIMIT 30`
    )
    .all(circleId, Date.now() - 7 * 86400_000, u.id) as any[];
  const feed = [];
  for (const r of rows) {
    const kudos = db.prepare("SELECT COUNT(*) AS n FROM kudos WHERE session_id = ?").get(r.id) as any;
    const mine = !!db.prepare("SELECT 1 FROM kudos WHERE session_id = ? AND from_user_id = ?").get(r.id, u.id);
    feed.push({
      sessionId: r.id,
      memberId: r.user_id,
      memberName: r.member_name,
      startedAt: r.started_at,
      durationSec: r.duration_sec,
      sessionType: r.session_type,
      mood: r.mood,
      kudos: kudos.n,
      kudosFromMe: mine,
    });
  }
  return c.json({ feed });
});

social.get("/circles/:id/leaderboard", (c) => {
  const u = currentUser(c) as UserRow;
  const circleId = String(c.req.param("id"));
  if (!circleRole(circleId, u.id)) return c.json({ error: "Not a member" }, 403);
  const optIn = JSON.parse((db.prepare("SELECT settings_json FROM users WHERE id = ?").get(u.id) as any)?.settings_json || "{}").leaderboardOptIn !== false;
  if (!optIn) return c.json({ leaderboard: [], optedOut: true });
  const rows = db
    .prepare(
      `SELECT COALESCE(us.display_name, us.username) AS name, SUM(s.duration_sec)/60 AS minutes
       FROM sessions s JOIN circle_members cm ON cm.circle_id = ? AND cm.user_id = s.user_id
       JOIN users us ON us.id = s.user_id
       WHERE s.started_at > ? GROUP BY s.user_id ORDER BY minutes DESC LIMIT 10`
    )
    .all(circleId, Date.now() - 7 * 86400_000) as any[];
  return c.json({ leaderboard: rows.map((r) => ({ name: r.name, minutes: r.minutes })), optedOut: false });
});

// ---------- Scheduled sessions ----------
social.get("/scheduled", (c) => {
  const u = currentUser(c) as UserRow;
  const rows = db
    .prepare(
      `SELECT ss.*, ci.name AS circle_name, gr.name AS group_name FROM scheduled_sessions ss
       LEFT JOIN circles ci ON ci.id = ss.circle_id
       LEFT JOIN groups gr ON gr.id = ss.group_id
       WHERE ss.start_time > ? AND (
         (ss.circle_id IS NOT NULL AND EXISTS (SELECT 1 FROM circle_members WHERE circle_id = ss.circle_id AND user_id = ?)) OR
         (ss.group_id IS NOT NULL AND EXISTS (SELECT 1 FROM group_members WHERE group_id = ss.group_id AND user_id = ?)) OR
         ss.created_by = ?
       ) ORDER BY ss.start_time LIMIT 50`
    )
    .all(Date.now() - 3600_000, u.id, u.id, u.id) as any[];
  return c.json({
    sessions: rows.map((r) => ({
      id: r.id,
      title: r.title,
      startTime: r.start_time,
      isVideo: !!r.is_video,
      videoRoomId: r.video_room_id,
      circleId: r.circle_id,
      circleName: r.circle_name,
      groupId: r.group_id,
      groupName: r.group_name,
      createdBy: r.created_by,
      mine: r.created_by === u.id,
    })),
  });
});

social.post("/scheduled", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const title = String(body.title || "").trim().slice(0, 80);
  const startTime = Number(body.startTime);
  if (!title || !Number.isFinite(startTime)) return c.json({ error: "Title and start time required" }, 400);
  if (body.circleId && !circleRole(String(body.circleId), u.id)) return c.json({ error: "Not a circle member" }, 403);
  const id = newId("sc");
  db.prepare(
    "INSERT INTO scheduled_sessions (id, circle_id, group_id, title, start_time, is_video, video_room_id, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)"
  ).run(
    id,
    body.circleId ? String(body.circleId) : null,
    body.groupId ? String(body.groupId) : null,
    title,
    startTime,
    body.isVideo ? 1 : 0,
    body.isVideo ? newId("room") : null,
    u.id,
    Date.now()
  );
  db.prepare("INSERT OR IGNORE INTO scheduled_session_participants (scheduled_session_id, user_id, rsvp) VALUES (?, ?, 'yes')").run(id, u.id);
  return c.json({ ok: true, id });
});

social.post("/scheduled/:id/rsvp", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const rsvp = body.rsvp === "no" ? "no" : "yes";
  db.prepare("INSERT OR REPLACE INTO scheduled_session_participants (scheduled_session_id, user_id, rsvp) VALUES (?, ?, ?)").run(
    String(c.req.param("id")),
    u.id,
    rsvp
  );
  return c.json({ ok: true });
});

social.get("/scheduled/:id/participants", (c) => {
  const rows = db
    .prepare(
      `SELECT p.rsvp, COALESCE(u.display_name, u.username) AS name, u.id FROM scheduled_session_participants p JOIN users u ON u.id = p.user_id WHERE p.scheduled_session_id = ?`
    )
    .all(String(c.req.param("id"))) as any[];
  return c.json({ participants: rows.map((r) => ({ id: r.id, name: r.name, rsvp: r.rsvp })) });
});

// ---------- Groups ----------
social.get("/groups", (c) => {
  const u = currentUser(c) as UserRow;
  const rows = db
    .prepare(
      `SELECT g.*, (SELECT COUNT(*) FROM group_members gm WHERE gm.group_id = g.id) AS member_count,
              EXISTS (SELECT 1 FROM group_members WHERE group_id = g.id AND user_id = ?) AS is_member
       FROM groups g ORDER BY member_count DESC LIMIT 50`
    )
    .all(u.id) as any[];
  const visible = rows.filter((r) => r.visibility === "public" || r.is_member);
  return c.json({
    groups: visible.map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description,
      visibility: r.visibility,
      members: r.member_count,
      isMember: !!r.is_member,
    })),
  });
});

social.post("/groups", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 60);
  if (!name) return c.json({ error: "Name required" }, 400);
  const id = newId("grp");
  const visibility = body.visibility === "private" ? "private" : "public";
  db.prepare("INSERT INTO groups (id, name, description, visibility, invite_code, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)").run(
    id,
    name,
    String(body.description || "").slice(0, 400),
    visibility,
    visibility === "private" ? inviteCode() : null,
    u.id,
    Date.now()
  );
  db.prepare("INSERT INTO group_members (group_id, user_id, role) VALUES (?, ?, 'moderator')").run(id, u.id);
  return c.json({ ok: true, id });
});

social.post("/groups/join", async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const g = db.prepare("SELECT * FROM groups WHERE id = ? OR invite_code = ?").get(String(body.groupId || ""), String(body.inviteCode || "")) as any;
  if (!g) return c.json({ error: "Group not found" }, 404);
  if (g.visibility !== "public") {
    const code = String(body.inviteCode || "");
    if (!code || code !== g.invite_code) return c.json({ error: "Private group requires an invite code" }, 403);
  }
  db.prepare("INSERT OR IGNORE INTO group_members (group_id, user_id, role) VALUES (?, ?, 'member')").run(g.id, u.id);
  return c.json({ ok: true });
});

const chatRate = new Map<string, number>();
social.get("/groups/:id/messages", (c) => {
  const u = currentUser(c) as UserRow;
  const gid = String(c.req.param("id"));
  const isMember = db.prepare("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?").get(gid, u.id);
  const g = db.prepare("SELECT visibility FROM groups WHERE id = ?").get(gid) as any;
  if (!g) return c.json({ error: "Group not found" }, 404);
  if (g.visibility !== "public" && !isMember) return c.json({ error: "Members only" }, 403);
  const rows = db
    .prepare(
      `SELECT m.id, m.body, m.created_at, COALESCE(u.display_name, u.username) AS author FROM group_chat_messages m JOIN users u ON u.id = m.user_id WHERE m.group_id = ? ORDER BY m.created_at DESC LIMIT 60`
    )
    .all(gid) as any[];
  return c.json({ messages: rows.reverse() });
});

social.post("/groups/:id/messages", async (c) => {
  const u = currentUser(c) as UserRow;
  const gid = String(c.req.param("id"));
  if (!db.prepare("SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?").get(gid, u.id))
    return c.json({ error: "Join the group first" }, 403);
  const last = chatRate.get(u.id) ?? 0;
  if (Date.now() - last < 3000) return c.json({ error: "Slow down for stillness's sake" }, 429);
  chatRate.set(u.id, Date.now());
  const body = await c.req.json().catch(() => ({}));
  const text = String(body.body || "").trim().slice(0, 500);
  if (!text) return c.json({ error: "Empty message" }, 400);
  db.prepare("INSERT INTO group_chat_messages (id, group_id, user_id, body, created_at) VALUES (?, ?, ?, ?, ?)").run(newId("msg"), gid, u.id, text, Date.now());
  return c.json({ ok: true });
});

export default social;
