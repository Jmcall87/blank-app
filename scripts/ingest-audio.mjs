#!/usr/bin/env node
// Ingests a small starter set of public-domain ambient recordings from the
// Internet Archive into the sounds table via the admin API.
// Usage: ADMIN_TOKEN=<cookie value> node scripts/ingest-audio.mjs

import fs from "node:fs";
import path from "node:path";

const ARCHIVE_ITEMS = [
  { id: "AmbientRainRecordings", fileHint: "rain" },
];

const API = process.env.PRESENCE_API ?? "http://localhost:8787";
const TOKEN = process.env.ADMIN_TOKEN;

if (!TOKEN) {
  console.error("Set ADMIN_TOKEN=<presence_token cookie> for an admin account.");
  console.error("This script is optional — the app ships with a synthesized CC0 library.");
  process.exit(1);
}

async function searchArchive() {
  const res = await fetch(
    "https://archive.org/advancedsearch.php?q=" +
      encodeURIComponent('subject:"ambience" AND mediatype:(audio) AND licenseurl:*creativecommons*') +
      "&fl%5B%5D=identifier&fl%5B%5D=title&rows=12&output=json",
    { signal: AbortSignal.timeout(10000) }
  );
  if (!res.ok) throw new Error(`Archive search failed: ${res.status}`);
  const data = await res.json();
  return data.response?.docs ?? [];
}

async function main() {
  let docs = [];
  try {
    docs = await searchArchive();
    console.log(`Found ${docs.length} candidate recordings.`);
  } catch (e) {
    console.error("Network unavailable — skipping ingest.", e.message);
    process.exit(0);
  }
  for (const doc of docs.slice(0, 10)) {
    const metaRes = await fetch(`https://archive.org/metadata/${doc.identifier}`, { signal: AbortSignal.timeout(10000) }).catch(() => null);
    if (!metaRes?.ok) continue;
    const meta = await metaRes.json();
    const mp3 = (meta.files ?? []).find((f) => /\.(mp3|ogg)$/.test(f.name));
    if (!mp3) continue;
    const url = `https://archive.org/download/${doc.identifier}/${encodeURIComponent(mp3.name)}`;
    const res = await fetch(`${API}/api/admin/sounds`, {
      method: "POST",
      headers: { "content-type": "application/json", cookie: `presence_token=${TOKEN}` },
      body: JSON.stringify({
        title: String(doc.title ?? doc.identifier).slice(0, 80),
        category: "ingested",
        durationSec: Math.round(Number(mp3.length) || 600),
        audioUrl: url,
        source: `Internet Archive (${doc.identifier})`,
        license: meta.metadata?.licenseurl ?? "Verify before shipping",
      }),
    });
    console.log(res.ok ? `Added: ${doc.title ?? doc.identifier}` : `Failed: ${doc.identifier} (${res.status})`);
  }
}

main();
