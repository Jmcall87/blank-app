import { useEffect, useMemo, useRef, useState } from "react";
import maplibregl, { type Map as MLMap } from "maplibre-gl";
import "maplibre-gl/dist/maplibre-gl.css";
import { api } from "../lib/api";
import { Layout } from "../components/Layout";
import { usePresence, type CircleMemberLoc } from "../hooks/usePresence";
import { Odometer } from "../components/Breath";
import { nightPolygon, fetchRegionalWeather, type WeatherInfo } from "../lib/enrichment";

const TYPE_COLORS: Record<string, string> = {
  silent: "#6FD8C7",
  guided: "#F2A65A",
  sleep: "#8B7FD6",
  focus: "#E8785A",
  breathing: "#5CA8FF",
  mantra: "#D9C97A",
};

const TYPE_LABELS: Record<string, string> = {
  silent: "Silent sit",
  guided: "Guided",
  sleep: "Sleep",
  focus: "Focus",
  breathing: "Breath work",
  mantra: "Mantra",
};

interface HistoryData {
  since: number;
  bucketMs: number;
  buckets: Record<string, { lat: number; lng: number; type: string }[]>;
}

export default function MapPage() {
  const mapDiv = useRef<HTMLDivElement>(null);
  const mapRef = useRef<MLMap | null>(null);
  const [ready, setReady] = useState(false);
  const presence = usePresence(true);
  const [count, setCount] = useState(0);
  const [types, setTypes] = useState<Record<string, number>>({});
  const [demoSimulation, setDemoSimulation] = useState(false);
  const [hiddenTypes, setHiddenTypes] = useState<Set<string>>(new Set());
  const [heatmap, setHeatmap] = useState(false);
  const [showNight, setShowNight] = useState(true);
  const [listView, setListView] = useState(false);
  const [history, setHistory] = useState<HistoryData | null>(null);
  const [sliderVal, setSliderVal] = useState<number | null>(null);
  const [playing, setPlaying] = useState(false);
  const [leaderboard, setLeaderboard] = useState<{ country: string; minutes: number }[]>([]);
  const [weather, setWeather] = useState<WeatherInfo[]>([]);
  const [circleOverlay, setCircleOverlay] = useState(false);
  const [strangerState, setStrangerState] = useState<"off" | "waiting" | "paired">("off");
  const [monthMinutes, setMonthMinutes] = useState(0);
  const [optedInSharing, setOptedInSharing] = useState(() => localStorage.getItem("presence.mapOptIn") === "1");

  useEffect(() => {
    void api.get("/map/history").then(setHistory).catch(() => {});
    void api.get("/map/leaderboard").then((d) => setLeaderboard(d.week)).catch(() => {});
    void api.get("/map/summary").then((d) => {
      setCount(d.liveCount);
      setTypes(d.byType);
      setDemoSimulation(d.demoSimulation);
      setMonthMinutes(Math.round((d.dots?.length ?? 0) * 12));
    }).catch(() => {});
    void fetchRegionalWeather().then(setWeather).catch(() => {});
  }, []);

  useEffect(() => {
    if (!mapDiv.current || mapRef.current) return;
    const map = new maplibregl.Map({
      container: mapDiv.current,
      style: "https://basemaps.cartocdn.com/gl/dark-matter-nolabels-gl-style/style.json",
      center: [10, 22],
      zoom: 1.15,
      attributionControl: false,
    });
    mapRef.current = map;
    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), "top-right");
    map.on("load", () => {
      buildLayers(map);
      setReady(true);
      updateTerminator(map, showNight);
    });
    const id = setInterval(() => updateTerminator(map, showNight), 60000);
    return () => {
      clearInterval(id);
      map.remove();
      mapRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!ready) return;
    const map = mapRef.current!;
    const dots = presence.dots.filter((d) => !hiddenTypes.has(d.type));
    setSourceData(map, "dots", toGeoJSON(dots));
    setSourceData(map, "heat", toGeoJSON(sliderVal === null ? dots : []));
    if (history && sliderVal !== null) {
      const bucket = history.buckets[String(sliderVal)] ?? [];
      setSourceData(map, "hist", toGeoJSON(bucket.filter((d) => !hiddenTypes.has(d.type))));
    } else {
      setSourceData(map, "hist", emptyFC());
    }
  }, [presence.dots, hiddenTypes, ready, history, sliderVal]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current;
    updateTerminator(map, showNight);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [showNight, ready]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current!;
    const visibleTypes = Object.keys(TYPE_COLORS).filter((t) => !hiddenTypes.has(t));
    const filterExpr = ["in", ["get", "type"], ["literal", visibleTypes]] as any;
    ["dots-layer", "pulse-layer"].forEach((l) => map.setFilter(l, filterExpr));
    map.setLayoutProperty("heat-layer", "visibility", heatmap ? "visible" : "none");
    map.setLayoutProperty("dots-layer", "visibility", heatmap ? "none" : "visible");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [heatmap, hiddenTypes, ready]);

  useEffect(() => {
    if (!ready || !mapRef.current) return;
    const map = mapRef.current!;
    const all: CircleMemberLoc[] = Object.values(presence.circles).flat();
    const located = all.filter((m) => m.loc && !m.hiddenGhost).map((m) => ({ id: m.userId, lat: m.loc!.lat, lng: m.loc!.lng, type: "silent" }));
    setSourceData(map, "circleDots", toGeoJSON(circleOverlay ? located : []));
    const first = located[0];
    const lineCoords = located.length >= 2 ? located.map((l) => [l.lng, l.lat]) : [];
    setSourceData(map, "circleLines", lineCoords.length >= 2 ? ({ type: "Feature", properties: {}, geometry: { type: "LineString", coordinates: lineCoords } }) : emptyFC());
    if (located.length > 0 && !first) return;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presence.circles, circleOverlay, ready]);

  useEffect(() => {
    if (presence.paired) setStrangerState("paired");
    else if (strangerState === "waiting" && !presence.paired) return;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [presence.paired]);

  useEffect(() => {
    if (!playing) return;
    const id = setInterval(() => {
      setSliderVal((v) => {
        const next = (v ?? -1) + 1;
        if (next >= 144) {
          setPlaying(false);
          return 143;
        }
        return next;
      });
    }, 350);
    return () => clearInterval(id);
  }, [playing]);

  function toggleStranger() {
    if (strangerState !== "off") {
      presence.send({ type: "stranger_cancel" });
      setStrangerState("off");
    } else {
      presence.send({ type: "stranger_opt_in" });
      setStrangerState("waiting");
    }
  }

  function toggleMapShare() {
    const next = !optedInSharing;
    setOptedInSharing(next);
    localStorage.setItem("presence.mapOptIn", next ? "1" : "0");
    void api.patch("/me", { showOnMap: next });
  }

  const milestone = monthMinutes >= 10000;

  return (
    <Layout title="World">
      <div className="rise-in space-y-4">
        <section className="rounded-2xl border border-mist/10 bg-veil/50 p-5 text-center">
          <Odometer value={count} className="font-display text-4xl text-sea" />
          <p className="mt-1 text-sm text-mist/60">people meditating right now</p>
          <p className="mt-2 text-xs text-mist/40">
            Anonymous dots, shifted 5–10 km server-side. No names, no profiles, no directions. Ever.
            {demoSimulation && " Demo includes simulated community activity."}
          </p>
        </section>

        {!listView && (
          <div ref={mapDiv} className="relative h-[58vh] overflow-hidden rounded-2xl border border-mist/10" aria-label="Global meditation map" role="application" />
        )}

        <div className="flex flex-wrap items-center gap-2">
          <Toggle checked={listView} onChange={setListView} label="List view (accessible)" />
          <Toggle checked={showNight && !listView} onChange={(v) => setShowNight(v)} label="Day / night" />
          <Toggle checked={heatmap} onChange={setHeatmap} label="Density glow" />
          <Toggle checked={circleOverlay} onChange={setCircleOverlay} label="Circle links" />
        </div>

        {!listView && (
          <>
            <div className="flex flex-wrap gap-2">
              {Object.entries(TYPE_COLORS).map(([t, color]) => (
                <button
                  key={t}
                  onClick={() =>
                    setHiddenTypes((prev) => {
                      const n = new Set(prev);
                      if (n.has(t)) n.delete(t);
                      else n.add(t);
                      return n;
                    })
                  }
                  aria-pressed={!hiddenTypes.has(t)}
                  className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${hiddenTypes.has(t) ? "border-mist/10 text-mist/35" : "border-mist/25 text-mist/80"}`}
                >
                  <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
                  {TYPE_LABELS[t]}
                </button>
              ))}
            </div>

            {history && (
              <div className="space-y-1 rounded-xl border border-mist/10 bg-veil/40 p-3">
                <label htmlFor="replay" className="text-xs text-mist/55">Replay the last 24 hours</label>
                <div className="flex items-center gap-3">
                  <button onClick={() => { if (sliderVal === null) setSliderVal(0); setPlaying(!playing); }} className="text-sea" aria-label={playing ? "Pause replay" : "Play replay"}>
                    {playing ? "❚❚" : "▶"}
                  </button>
                  <input id="replay" type="range" min={0} max={143} value={sliderVal ?? 0} disabled={sliderVal === null} onChange={(e) => { setPlaying(false); setSliderVal(Number(e.target.value)); }} className="flex-1" />
                  <span className="w-14 text-right text-xs tabular-nums text-mist/55">{sliderVal === null ? "now" : `${String(Math.floor(sliderVal / 6)).padStart(2, "0")}:${String((sliderVal % 6) * 10).padStart(2, "0")}`}</span>
                  {sliderVal !== null && (
                    <button onClick={() => { setSliderVal(null); setPlaying(false); }} className="text-xs text-mist/50 hover:text-mist">Live</button>
                  )}
                </div>
              </div>
            )}

            {weather.length > 0 && (
              <div className="flex flex-wrap gap-2 text-xs text-mist/60">
                {weather.map((w) => (
                  <span key={w.label} className="rounded-full border border-mist/15 px-2.5 py-1">{w.icon} {w.label}</span>
                ))}
              </div>
            )}
          </>
        )}

        {listView && (
          <section className="space-y-4 rounded-xl border border-mist/10 bg-veil/40 p-4" aria-label="Live activity as text">
            <h2 className="text-sm uppercase tracking-widest text-mist/50">Sitting now, by practice</h2>
            <table className="w-full text-sm">
              <tbody>
                {Object.entries(types).map(([t, n]) => (
                  <tr key={t} className="border-b border-mist/5">
                    <td className="py-1.5">{TYPE_LABELS[t] ?? t}</td>
                    <td className="py-1.5 text-right tabular-nums text-sea">{n}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <h2 className="pt-2 text-sm uppercase tracking-widest text-mist/50">Minutes this week, by region</h2>
            <ol className="space-y-1 text-sm">
              {leaderboard.map((r, i) => (
                <li key={r.country} className="flex justify-between border-b border-mist/5 pb-1">
                  <span>{i + 1}. {r.country}</span>
                  <span className="tabular-nums text-mist/70">{r.minutes.toLocaleString()} min</span>
                </li>
              ))}
              {leaderboard.length === 0 && <li className="text-mist/45">No regional data yet.</li>}
            </ol>
          </section>
        )}

        {!listView && leaderboard.length > 0 && (
          <section aria-label="Regional leaderboard">
            <h2 className="mb-2 text-sm uppercase tracking-widest text-mist/50">This week by country</h2>
            <ol className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-3">
              {leaderboard.slice(0, 6).map((r, i) => (
                <li key={r.country} className="flex justify-between border-b border-mist/5 pb-0.5">
                  <span className="truncate">{i + 1}. {r.country}</span>
                  <span className="tabular-nums text-mist/55">{Math.round(r.minutes / 100) / 10}k</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="flex flex-col gap-3 rounded-xl border border-mist/10 bg-veil/40 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="font-medium">Meditate with a stranger</div>
            <p className="text-xs text-mist/55">
              Opt in to be silently paired with one other meditator worldwide. No chat, no names — two dots breathing in sync.
            </p>
            {presence.paired && (
              <p className="mt-1 text-sm text-dawn" role="status">Paired with a stranger — begin your silent sit together.</p>
            )}
            {strangerState === "waiting" && !presence.paired && <p className="mt-1 text-xs text-mist/50">Waiting for another meditator…</p>}
          </div>
          <button onClick={toggleStranger} className={`shrink-0 rounded-xl px-5 py-2.5 text-sm font-medium ${strangerState === "off" ? "bg-dawn text-dusk" : "border border-mist/30 text-mist"}`}>
            {strangerState === "off" ? "Pair me" : "Leave pairing"}
          </button>
        </section>

        <section className="flex items-center justify-between rounded-xl border border-mist/10 bg-veil/40 p-4">
          <div>
            <div className="font-medium">Appear on the world map</div>
            <p className="text-xs text-mist/55">Always anonymous &amp; jittered. Revoking deletes recent location data immediately.</p>
          </div>
          <Switch checked={optedInSharing} onChange={toggleMapShare} />
        </section>

        {milestone && (
          <p className="rounded-xl bg-gradient-to-r from-dawn/20 to-ember/20 p-4 text-center text-sm text-mist/80" role="status">
            ✦ Collective milestone: thousands of shared hours this month — a marker floats mid-ocean for everyone, belonging nowhere.
          </p>
        )}
      </div>
    </Layout>
  );
}

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      role="switch"
      aria-checked={checked}
      className={`rounded-full border px-3.5 py-1.5 text-xs transition-colors ${checked ? "border-sea/60 bg-sea/15 text-sea" : "border-mist/20 text-mist/55"}`}
    >
      {label}
    </button>
  );
}

function Switch({ checked, onChange }: { checked: boolean; onChange: () => void }) {
  return (
    <button role="switch" aria-checked={checked} onClick={onChange} className={`relative h-7 w-12 shrink-0 rounded-full transition-colors ${checked ? "bg-sea" : "bg-veil border border-mist/25"}`}>
      <span className={`absolute top-1 h-5 w-5 rounded-full bg-white transition-all ${checked ? "left-6" : "left-1"}`} />
    </button>
  );
}

function toGeoJSON(dots: { lat: number; lng: number; type?: string; id?: string }[]): any {
  return {
    type: "FeatureCollection",
    features: dots.map((d) => ({
      type: "Feature",
      properties: { type: d.type ?? "silent", id: d.id ?? "" },
      geometry: { type: "Point", coordinates: [d.lng, d.lat] },
    })),
  };
}

function emptyFC(): any {
  return { type: "FeatureCollection", features: [] };
}

function setSourceData(map: MLMap, name: string, data: any) {
  const src = map.getSource(name);
  if (src && "setData" in src) (src as any).setData(data);
}

function updateTerminator(map: MLMap, show: boolean) {
  const src: any = map.getSource("night");
  if (!src) return;
  map.setLayoutProperty("night-fill", "visibility", show ? "visible" : "none");
  src.setData({
    type: "Feature",
    properties: {},
    geometry: { type: "Polygon", coordinates: [nightPolygon(new Date()).map(([lng, lat]) => [lng, lat])] },
  });
}

function buildLayers(map: MLMap) {
  map.addSource("night", { type: "geojson", data: emptyFC() });
  map.addLayer({
    id: "night-fill",
    type: "fill",
    source: "night",
    layout: {},
    paint: { "fill-color": "#0a0e24", "fill-opacity": 0.42 },
  });

  const dotsFC = toGeoJSON([]);
  map.addSource("dots", { type: "geojson", data: dotsFC });
  map.addSource("heat", { type: "geojson", data: emptyFC() });
  map.addSource("hist", { type: "geojson", data: emptyFC() });
  map.addSource("circleDots", { type: "geojson", data: emptyFC() });
  map.addSource("circleLines", { type: "geojson", data: emptyFC() });

  map.addLayer({
    id: "heat-layer",
    type: "heatmap",
    source: "heat",
    layout: { visibility: "none" },
    paint: {
      "heatmap-weight": 1,
      "heatmap-intensity": 1.1,
      "heatmap-radius": 38,
      "heatmap-opacity": 0.55,
      "heatmap-color": [
        "interpolate",
        ["linear"],
        ["heatmap-density"],
        0,
        "rgba(14,17,35,0)",
        0.4,
        "#1B2044",
        0.7,
        "#6FD8C7",
        1,
        "#F2A65A",
      ],
    },
  });

  map.addLayer({
    id: "hist-layer",
    type: "circle",
    source: "hist",
    paint: {
      "circle-color": ["match", ["get", "type"], ...Object.entries(TYPE_COLORS).flat(), "#6FD8C7"] as any,
      "circle-radius": 5,
      "circle-opacity": 0.75,
    },
  });

  map.addLayer({
    id: "pulse-layer",
    type: "circle",
    source: "dots",
    paint: {
      "circle-color": ["match", ["get", "type"], ...Object.entries(TYPE_COLORS).flat(), "#6FD8C7"] as any,
      "circle-radius": 0,
      "circle-opacity": 0.28,
    },
  });

  map.addLayer({
    id: "dots-layer",
    type: "circle",
    source: "dots",
    paint: {
      "circle-color": ["match", ["get", "type"], ...Object.entries(TYPE_COLORS).flat(), "#6FD8C7"] as any,
      "circle-radius": 4.5,
      "circle-stroke-width": 1,
      "circle-stroke-color": "rgba(231,233,245,0.5)",
    },
  });

  map.addLayer({
    id: "circle-lines",
    type: "line",
    source: "circleLines",
    layout: { "line-cap": "round", "line-join": "round" },
    paint: { "line-color": "#F2A65A", "line-width": 1.6, "line-opacity": 0.85, "line-dasharray": [1, 2] },
  });

  map.addLayer({
    id: "circle-dots",
    type: "circle",
    source: "circleDots",
    paint: {
      "circle-color": "#F2A65A",
      "circle-radius": 6,
      "circle-stroke-width": 2,
      "circle-stroke-color": "rgba(242,166,90,0.35)",
    },
  });

  let start: number | null = null;
  const animatePulse = (ts: number) => {
    if (start === null) start = ts;
    const t = ((ts - start) / 10000) % 1;
    const phase = t < 0.4 ? t / 0.4 : 1 - (t - 0.4) / 0.6;
    try {
      map.setPaintProperty("pulse-layer", "circle-radius", 4 + phase * 16);
      map.setPaintProperty("pulse-layer", "circle-opacity", 0.05 + phase * 0.3);
    } catch {}
    requestAnimationFrame(animatePulse);
  };
  requestAnimationFrame(animatePulse);
}
