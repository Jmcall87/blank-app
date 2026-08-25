import WebSocket from "ws";

const cookie = process.argv[2];
const ws = new WebSocket("ws://localhost:8787/ws", { headers: cookie ? { cookie } : {} });
let hello = false;
let snapshot = false;

const timeout = setTimeout(() => {
  console.error(`WS FAIL (hello=${hello} snapshot=${snapshot})`);
  process.exit(1);
}, 8000);

ws.on("message", (raw) => {
  const msg = JSON.parse(raw.toString());
  if (msg.type === "hello") {
    hello = true;
    console.log(`  ok  ws hello (authenticated=${msg.authenticated})`);
  }
  if (msg.type === "snapshot") {
    snapshot = true;
    console.log(`  ok  ws snapshot (count=${msg.count})`);
  }
  if (hello && snapshot) {
    clearTimeout(timeout);
    ws.close();
    console.log("ALL WEBSOCKET TESTS PASSED");
    process.exit(0);
  }
});

ws.on("open", () => {
  ws.send(JSON.stringify({ type: "start", sessionType: "silent", coords: { lat: 51.5, lng: -0.12 } }));
});
ws.on("error", (e) => {
  console.error("WS error:", e.message);
  process.exit(1);
});
