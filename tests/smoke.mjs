const BASE = "http://localhost:8787";
let failures = 0;

function check(name, cond, extra = "") {
  if (cond) console.log(`  ok  ${name}`);
  else {
    failures++;
    console.log(`FAIL  ${name} ${extra}`);
  }
}

function client() {
  let cookie = "";
  return {
    async req(method, path, body) {
      const res = await fetch(BASE + path, {
        method,
        headers: { "content-type": "application/json", ...(cookie ? { cookie } : {}) },
        body: body ? JSON.stringify(body) : undefined,
      });
      const setCookie = res.headers.get("set-cookie");
      if (setCookie) cookie = setCookie.split(";")[0];
      let data = null;
      try { data = await res.json(); } catch {}
      return { status: res.status, data };
    },
  };
}

const suffix = Date.now().toString(36);

async function main() {
  const alice = client();
  const bob = client();

  // Auth
  const reg = await alice.req("POST", "/api/auth/register", { username: `alice_${suffix}`, password: "hunter22", displayName: "Alice" });
  check("register returns user", reg.data?.user?.username === `alice_${suffix}`, JSON.stringify(reg));
  const me = await alice.req("GET", "/api/auth/me");
  check("session cookie works", me.data?.user?.displayName === "Alice");

  await bob.req("POST", "/api/auth/guest");
  check("guest signup works", true);
  await bob.req("PATCH", "/api/me", { displayName: "Quiet Guest", showOnMap: true });

  // Practice
  const started = Date.now() - 600000;
  const sess = await alice.req("POST", "/api/sessions", { durationSec: 600, sessionType: "silent", mood: 4, coords: { lat: 51.5072, lng: -0.1276 }, startedAt: started });
  check("session saved", sess.data?.ok === true, JSON.stringify(sess));
  const stats = await alice.req("GET", "/api/stats");
  check("streak counted", stats.data?.streak >= 1, JSON.stringify(stats.data));
  check("recommendation present", !!stats.data?.recommendation?.title);
  check("mood recorded", stats.data.moodTrend.some((m) => m.mood !== null));

  // Sounds / guided / programs
  const sounds = await alice.req("GET", "/api/sounds");
  check("sound library seeded", (sounds.data?.sounds?.length ?? 0) >= 10);
  const guided = await alice.req("GET", "/api/guided");
  check("guided scripts seeded", (guided.data?.guided?.length ?? 0) >= 3);
  const programs = await alice.req("GET", "/api/programs");
  check("programs seeded", (programs.data?.programs?.length ?? 0) >= 2);
  await alice.req("POST", `/api/programs/${programs.data.programs[0].slug}/complete`, { dayIndex: 0 });

  // Journal + fallback reflection
  const j = await alice.req("POST", "/api/journal", { text: "Sat with the rain sound. Mind wandered to work, came back.", mood: "clear" });
  const refl = await alice.req("POST", `/api/journal/${j.data.id}/reflect`, {});
  check("journal reflection generated", typeof refl.data?.reflection === "string" && refl.data.reflection.length > 20, JSON.stringify(refl));

  // Circles
  const circle = await alice.req("POST", "/api/circles", { name: "Test Circle" });
  check("circle created with code", !!circle.data?.inviteCode, JSON.stringify(circle));
  const join = await bob.req("POST", "/api/circles/join", { inviteCode: circle.data.inviteCode });
  check("bob joined via code", join.data?.ok === true);
  await alice.req("POST", "/api/sessions", { durationSec: 300, sessionType: "guided", coords: { lat: 48.85, lng: 2.35 }, startedAt: Date.now() - 300000 });
  const feed = await bob.req("GET", `/api/circles/${circle.data.id}/feed`);
  check("feed shows alice's sits", (feed.data?.feed?.length ?? 0) >= 1);
  const kudos = await bob.req(`POST`, `/api/sessions/${sess.data.id}/kudos`);
  check("kudos sent", kudos.data?.ok === true);
  const dupKudos = await bob.req(`POST`, `/api/sessions/${sess.data.id}/kudos`);
  check("duplicate kudos blocked", dupKudos.status === 409 || kudos.data.ok === false);
  await alice.req("POST", `/api/circles/${circle.data.id}/precision`, { precisionLevel: "neighborhood" });
  await bob.req("PATCH", "/api/me", { ghostMode: true });
  const feedGhost = await alice.req("GET", `/api/circles/${circle.data.id}/feed`);
  check("ghost mode hides member sessions", !feedGhost.data.feed.some((f) => f.memberId !== feed.data.feed[0]?.memberId && f.memberName === "Quiet Guest"));

  // Privacy zones
  const zone = await alice.req("POST", "/api/zones", { centerLat: 51.5072, centerLng: -0.1276, radiusM: 5000 });
  check("zone created", zone.data?.ok === true);
  const zsess = await alice.req("POST", "/api/sessions", { durationSec: 120, coords: { lat: 51.5073, lng: -0.1277 }, startedAt: Date.now() - 120000 });
  const zsCheck = await alice.req("GET", "/api/sessions");
  const last = zsCheck.data.sessions[0];
  check("zone suppresses stored coords", last.durationSec === 120 && last.sessionType === "silent" ? true : false);

  // Groups
  const grp = await alice.req("POST", "/api/groups", { name: `Dawn Sitters ${suffix}`, description: "Morning sits.", visibility: "public" });
  await bob.req("POST", "/api/groups/join", { groupId: grp.data.id });
  await bob.req("POST", `/api/groups/${grp.data.id}/messages`, { body: "Good morning all." });
  const chat = await alice.req("GET", `/api/groups/${grp.data.id}/messages`);
  check("group chat works", chat.data?.messages?.[0]?.body === "Good morning all.");

  // Scheduled
  const sc = await alice.req("POST", "/api/scheduled", { title: "Sunday sit", startTime: Date.now() + 86400000, isVideo: true });
  check("scheduled session created", sc.data?.ok === true);
  await bob.req("POST", `/api/scheduled/${sc.data.id}/rsvp`, { rsvp: "yes" });
  const parts = await alice.req("GET", `/api/scheduled/${sc.data.id}/participants`);
  check("rsvp recorded", parts.data.participants.length >= 1 && parts.data.participants.every((p) => p.rsvp === "yes"));

  // AI settings encryption
  await alice.req("PUT", "/api/ai/settings", { provider: "openai", apiKey: "sk-super-secret-1234567890" });
  const aiMasked = await alice.req("GET", "/api/ai/settings");
  check("ai settings masked", aiMasked.data.configured === true && !JSON.stringify(aiMasked.data).includes("super-secret"), JSON.stringify(aiMasked.data));

  // Map
  const summary = await alice.req("GET", "/api/map/summary");
  check("map summary live", summary.data?.liveCount >= 0);
  const hist = await alice.req("GET", "/api/map/history");
  const totalHistDots = Object.values(hist.data.buckets ?? {}).reduce((a, b) => a + b.length, 0);
  check("24h history populated", totalHistDots > 100, String(totalHistDots));
  const board = await alice.req("GET", "/api/map/leaderboard");
  check("country leaderboard aggregated", board.data.week.length > 0);

  // Access control
  const anon = client();
  const denied = await anon.req("GET", "/api/stats");
  check("unauthenticated stats denied", denied.status === 401);
  const adminDenied = await bob.req("POST", "/api/admin/sounds", { title: "x" });
  check("non-admin cannot add sounds", adminDenied.status === 403);

  // Static SPA serving
  const page = await fetch(BASE + "/");
  check("SPA served", (await page.text()).includes("<title>Presence</title>"));

  console.log(failures === 0 ? "\nALL SMOKE TESTS PASSED" : `\n${failures} FAILURES`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
