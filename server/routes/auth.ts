import crypto from "node:crypto";
import { Hono } from "hono";
import { db, newId } from "../db";
import {
  hashPassword,
  verifyPassword,
  createAuthSession,
  setAuthCookie,
  clearAuthCookie,
  requireAuth,
  currentUser,
  publicUser,
  type UserRow,
} from "../auth";

const auth = new Hono();

auth.post("/register", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const username = String(body.username || "").trim().toLowerCase();
  const password = String(body.password || "");
  if (!/^[a-z0-9_.-]{3,32}$/.test(username)) return c.json({ error: "Username must be 3–32 chars (a-z, 0-9, _ . -)" }, 400);
  if (password.length < 6) return c.json({ error: "Password must be at least 6 characters" }, 400);
  const existing = db.prepare("SELECT id FROM users WHERE username = ?").get(username);
  if (existing) return c.json({ error: "Username taken" }, 409);
  const id = newId("u");
  const realUsers = (db.prepare("SELECT COUNT(*) AS n FROM users WHERE password_hash IS NOT NULL").get() as any).n;
  db.prepare(
    "INSERT INTO users (id, username, password_hash, display_name, created_at, is_admin) VALUES (?, ?, ?, ?, ?, ?)"
  ).run(id, username, hashPassword(password), String(body.displayName || username).slice(0, 48), Date.now(), realUsers === 0 ? 1 : 0);
  setAuthCookie(c, createAuthSession(id));
  return c.json({ user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as UserRow) });
});

auth.post("/login", async (c) => {
  const body = await c.req.json().catch(() => ({}));
  const username = String(body.username || "").trim().toLowerCase();
  const row = db.prepare("SELECT * FROM users WHERE username = ?").get(username) as any;
  if (!row || !row.password_hash || !verifyPassword(String(body.password || ""), row.password_hash))
    return c.json({ error: "Invalid username or password" }, 401);
  setAuthCookie(c, createAuthSession(row.id));
  return c.json({ user: publicUser(row) });
});

auth.post("/guest", async (c) => {
  const id = newId("g");
  const username = `guest_${crypto.randomUUID().slice(0, 8)}`;
  db.prepare("INSERT INTO users (id, username, display_name, created_at) VALUES (?, ?, ?, ?)").run(
    id,
    username,
    "Quiet Guest",
    Date.now()
  );
  setAuthCookie(c, createAuthSession(id));
  return c.json({ user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(id) as unknown as UserRow) });
});

auth.post("/logout", async (c) => {
  const token = c.req.header("cookie")?.match(/presence_token=([a-f0-9]+)/)?.[1];
  if (token) db.prepare("DELETE FROM auth_sessions WHERE token = ?").run(token);
  clearAuthCookie(c);
  return c.json({ ok: true });
});

auth.get("/me", requireAuth, (c) => {
  return c.json({ user: publicUser(currentUser(c) as UserRow) });
});

auth.patch("/me", requireAuth, async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json().catch(() => ({}));
  const displayName = body.displayName !== undefined ? String(body.displayName).slice(0, 48) : undefined;
  const showOnMap = body.showOnMap !== undefined ? (body.showOnMap ? 1 : 0) : undefined;
  const ghostMode = body.ghostMode !== undefined ? (body.ghostMode ? 1 : 0) : undefined;
  const settings = body.settings !== undefined ? JSON.stringify(body.settings ?? {}) : undefined;
  db.prepare(
    `UPDATE users SET
       display_name = COALESCE(?, display_name),
       show_on_map = COALESCE(?, show_on_map),
       ghost_mode = COALESCE(?, ghost_mode),
       settings_json = COALESCE(?, settings_json)
     WHERE id = ?`
  ).run(displayName ?? null, showOnMap ?? null, ghostMode ?? null, settings ?? null, u.id);
  if (ghostMode === 1) {
    db.prepare("DELETE FROM sessions WHERE user_id = ? AND started_at > ?").run(u.id, Date.now() - 3600_000);
  }
  return c.json({ user: publicUser(db.prepare("SELECT * FROM users WHERE id = ?").get(u.id) as unknown as UserRow) });
});

// Habit stacking
auth.get("/habits", requireAuth, (c) => {
  const rows = db.prepare("SELECT * FROM habits WHERE user_id = ? ORDER BY created_at").all(currentUser(c).id);
  return c.json({
    habits: rows.map((r: any) => ({ id: r.id, triggerText: r.trigger_text, label: r.label, lastDoneAt: r.last_done_at })),
  });
});

auth.post("/habits", requireAuth, async (c) => {
  const u = currentUser(c) as UserRow;
  const body = await c.req.json();
  const id = newId("hab");
  db.prepare("INSERT INTO habits (id, user_id, trigger_text, label, created_at) VALUES (?, ?, ?, ?, ?)").run(
    id,
    u.id,
    String(body.triggerText || "").slice(0, 120),
    String(body.label || "").slice(0, 120),
    Date.now()
  );
  return c.json({ ok: true, id });
});

auth.post("/habits/:id/done", requireAuth, (c) => {
  db.prepare("UPDATE habits SET last_done_at = ? WHERE id = ? AND user_id = ?").run(Date.now(), String(c.req.param("id")), currentUser(c).id);
  return c.json({ ok: true });
});

auth.delete("/habits/:id", requireAuth, (c) => {
  db.prepare("DELETE FROM habits WHERE id = ? AND user_id = ?").run(String(c.req.param("id")), currentUser(c).id);
  return c.json({ ok: true });
});

export default auth;
