import crypto from "node:crypto";
import type { Context, Next } from "hono";
import { getCookie } from "hono/cookie";
import { db, newId } from "./db";

const SESSION_DAYS = 30;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 32).toString("hex");
  return `${salt}$${hash}`;
}

export function verifyPassword(password: string, stored: string | null): boolean {
  if (!stored) return false;
  const [salt, hash] = stored.split("$");
  if (!salt || !hash) return false;
  const candidate = crypto.scryptSync(password, salt, 32).toString("hex");
  return crypto.timingSafeEqual(Buffer.from(candidate, "hex"), Buffer.from(hash, "hex"));
}

export interface UserRow {
  id: string;
  username: string;
  display_name: string | null;
  show_on_map: number;
  ghost_mode: number;
  is_admin: number;
  settings_json: string;
}

export function createAuthSession(userId: string): string {
  const token = crypto.randomBytes(32).toString("hex");
  const now = Date.now();
  db.prepare("INSERT INTO auth_sessions (token, user_id, created_at, expires_at) VALUES (?, ?, ?, ?)").run(
    token,
    userId,
    now,
    now + SESSION_DAYS * 86400_000
  );
  return token;
}

export function setAuthCookie(c: Context, token: string) {
  c.header(
    "Set-Cookie",
    `presence_token=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}`
  );
}

export function clearAuthCookie(c: Context) {
  c.header("Set-Cookie", "presence_token=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0");
}

export function userFromContext(c: Context): UserRow | null {
  const token = getCookie(c, "presence_token");
  if (!token) return null;
  const row = db
    .prepare(
      `SELECT u.* FROM auth_sessions s JOIN users u ON u.id = s.user_id
       WHERE s.token = ? AND s.expires_at > ?`
    )
    .get(token, Date.now()) as any;
  return row ?? null;
}

export async function requireAuth(c: Context, next: Next) {
  const user = userFromContext(c);
  if (!user) return c.json({ error: "Not signed in" }, 401);
  c.set("user", user);
  await next();
}

export async function requireAdmin(c: Context, next: Next) {
  const user = userFromContext(c) as UserRow | undefined;
  if (!user || !user.is_admin) return c.json({ error: "Admin only" }, 403);
  await next();
}

export function currentUser(c: Context): UserRow {
  return (c as any).get("user") as UserRow;
}

export function publicUser(u: UserRow) {
  return {
    id: u.id,
    username: u.username,
    displayName: u.display_name || u.username,
    showOnMap: !!u.show_on_map,
    ghostMode: !!u.ghost_mode,
    isAdmin: !!u.is_admin,
    settings: JSON.parse(u.settings_json || "{}"),
  };
}
