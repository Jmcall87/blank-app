import { serve } from "@hono/node-server";
import { serveStatic } from "@hono/node-server/serve-static";
import { Hono } from "hono";
import fs from "node:fs";
import path from "node:path";
import type { Server } from "node:http";

import authRoutes from "./routes/auth";
import practiceRoutes from "./routes/practice";
import socialRoutes from "./routes/social";
import aiRoutes from "./routes/ai";
import mapRoutes from "./routes/map";
import { runSeeds } from "./seed";
import { seedDemoHistory } from "./demoHistory";
import { attachPresence } from "./presence";
import { requireAuth } from "./auth";

const app = new Hono();

app.get("/api/health", (c) => c.json({ ok: true, time: Date.now() }));

app.get("/api/video/token", (c) => {
  if (!process.env.LIVEKIT_API_KEY || !process.env.LIVEKIT_API_SECRET) {
    return c.json({ error: "LiveKit not configured. Set LIVEKIT_API_KEY and LIVEKIT_API_SECRET (see src/lib/video.ts)." }, 501);
  }
  return c.json({ error: "Token issuance requires the LiveKit server SDK — wire it in src/lib/video.ts." }, 501);
});

const GUARDED_PREFIXES = [
  "/api/sessions*",
  "/api/stats*",
  "/api/sounds*",
  "/api/guided*",
  "/api/journal*",
  "/api/programs*",
  "/api/zones*",
  "/api/circles*",
  "/api/scheduled*",
  "/api/groups*",
  "/api/habits*",
  "/api/admin*",
  "/api/ai/*",
];
for (const p of GUARDED_PREFIXES) app.use(p, requireAuth);

app.route("/api/auth", authRoutes);
app.route("/api", practiceRoutes);
app.route("/api", socialRoutes);
app.route("/api/ai", aiRoutes);
app.route("/api/map", mapRoutes);

const distDir = path.join(process.cwd(), "dist");
if (fs.existsSync(distDir)) {
  app.use("*", serveStatic({ root: "dist" }));
  app.get("*", (c) => c.html(fs.readFileSync(path.join(distDir, "index.html"), "utf8")));
}

const port = Number(process.env.PORT || 8787);
const server = serve({ fetch: app.fetch, port }, () => {
  console.log(`[presence] API listening on http://localhost:${port}`);
});

attachPresence(server as Server);

runSeeds();
if (process.env.DEMO_PRESENCE !== "0") {
  try {
    seedDemoHistory();
  } catch (e) {
    console.error("[presence] demo history seeding failed", e);
  }
}
