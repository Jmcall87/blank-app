export function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function jitterCoords(lat: number, lng: number, seed: string, radiusKm: number): { lat: number; lng: number } {
  const h = hashSeed(seed);
  const angle = ((h % 3600) / 3600) * Math.PI * 2;
  const r = radiusKm * (0.35 + (((h >>> 12) % 1000) / 1000) * 0.65);
  const dLat = (r * Math.cos(angle)) / 110.574;
  const dLng = (r * Math.sin(angle)) / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const newLat = clampLat(lat + dLat);
  const newLng = ((((lng + dLng + 180) % 360) + 360) % 360) - 180;
  return { lat: round5(newLat), lng: round5(newLng) };
}

function clampLat(v: number): number {
  return Math.max(-84, Math.min(84, v));
}

function round5(v: number): number {
  return Math.round(v * 1e5) / 1e5;
}

export type PrecisionLevel = "exact" | "neighborhood" | "city";

export function precisionRadius(level: PrecisionLevel): number {
  switch (level) {
    case "exact":
      return 0.12;
    case "neighborhood":
      return 0.8;
    case "city":
    default:
      return 9;
  }
}

export function inZone(lat: number, lng: number, zone: { center_lat: number; center_lng: number; radius_m: number }): boolean {
  const R = 6371000;
  const dLat = ((zone.center_lat - lat) * Math.PI) / 180;
  const dLng = ((zone.center_lng - lng) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat * Math.PI) / 180) * Math.cos((zone.center_lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(a)) <= zone.radius_m;
}
