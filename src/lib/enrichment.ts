export interface WeatherInfo {
  label: string;
  icon: string;
  tempC: number | null;
}

const WEATHER_CITIES = [
  { name: "San Francisco", lat: 37.77, lng: -122.42 },
  { name: "London", lat: 51.51, lng: -0.13 },
  { name: "Lagos", lat: 6.52, lng: 3.38 },
  { name: "Mumbai", lat: 19.08, lng: 72.88 },
  { name: "Tokyo", lat: 35.68, lng: 139.69 },
  { name: "Sydney", lat: -33.87, lng: 151.21 },
  { name: "São Paulo", lat: -23.55, lng: -46.63 },
];

function weatherIcon(code: number): string {
  if (code === 0 || code === 1) return "☀️";
  if (code === 2 || code === 3) return "☁️";
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return "🌧️";
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return "🌨️";
  if (code >= 95) return "⛈️";
  return "🌫️";
}

export async function fetchRegionalWeather(): Promise<WeatherInfo[]> {
  const lat = WEATHER_CITIES.map((c) => c.lat.toFixed(2)).join(",");
  const lng = WEATHER_CITIES.map((c) => c.lng.toFixed(2)).join(",");
  const res = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=weather_code,temperature_2m`,
    { signal: AbortSignal.timeout(4000) }
  );
  if (!res.ok) throw new Error("weather unavailable");
  const data = await res.json();
  return WEATHER_CITIES.map((city, i) => ({
    label: city.name,
    icon: weatherIcon(data[i]?.current?.weather_code ?? 3),
    tempC: Math.round(data[i]?.current?.temperature_2m ?? NaN),
  }));
}

export async function fetchQuote(): Promise<string> {
  try {
    const res = await fetch("https://api.quotable.io/random?tags=wisdom|spirituality|life", {
      signal: AbortSignal.timeout(3500),
    });
    if (!res.ok) throw new Error();
    const q = await res.json();
    return `“${q.content}” — ${q.author}`;
  } catch {
    const local = [
      "“Quiet is not the absence of sound, but the presence of attention.”",
      "“You should sit in meditation for twenty minutes a day. Unless you are busy — then you should sit for an hour.”",
      "“The quieter you become, the more you can hear.”",
    ];
    return local[Math.floor(Math.random() * local.length)];
  }
}

export function subsolarPoint(date: Date): { lat: number; lng: number } {
  const rad = Math.PI / 180;
  const start = Date.UTC(date.getUTCFullYear(), 0, 0);
  const dayOfYear = (date.getTime() - start) / 86400000;
  const declination = -23.44 * Math.cos(rad * (360 / 365.24) * (dayOfYear + 10));
  const utcHours = date.getUTCHours() + date.getUTCMinutes() / 60 + date.getUTCSeconds() / 3600;
  const lng = (12 - utcHours) * 15;
  return { lat: declination, lng: ((((lng + 180) % 360) + 360) % 360) - 180 };
}

export function nightPolygon(date: Date): [number, number][] {
  const sun = subsolarPoint(date);
  const decRad = (sun.lat * Math.PI) / 180;
  const pts: [number, number][] = [];
  for (let lng = -180; lng <= 180; lng += 2) {
    const H = ((lng - sun.lng) * Math.PI) / 180;
    const tanDec = Math.tan(decRad);
    let latDeg: number;
    if (Math.abs(tanDec) < 1e-6) {
      latDeg = Math.cos(H) > 0 ? -90 : 90;
    } else {
      const lat = Math.atan(-Math.cos(H) / tanDec);
      latDeg = (lat * 180) / Math.PI;
    }
    pts.push([lng, Math.max(-89.9, Math.min(89.9, latDeg))]);
  }
  const south: [number, number][] = [...pts].reverse().map(([lng]) => [lng, -90]);
  return [...pts, ...south];
}
