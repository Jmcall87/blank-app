export const DEMO_CITIES = [
  { city: "San Francisco", country: "United States", lat: 37.77, lng: -122.42 },
  { city: "New York", country: "United States", lat: 40.71, lng: -74.01 },
  { city: "Mexico City", country: "Mexico", lat: 19.43, lng: -99.13 },
  { city: "São Paulo", country: "Brazil", lat: -23.55, lng: -46.63 },
  { city: "Buenos Aires", country: "Argentina", lat: -34.6, lng: -58.38 },
  { city: "London", country: "United Kingdom", lat: 51.51, lng: -0.13 },
  { city: "Paris", country: "France", lat: 48.86, lng: 2.35 },
  { city: "Lagos", country: "Nigeria", lat: 6.52, lng: 3.38 },
  { city: "Cairo", country: "Egypt", lat: 30.04, lng: 31.24 },
  { city: "Berlin", country: "Germany", lat: 52.52, lng: 13.41 },
  { city: "Istanbul", country: "Türkiye", lat: 41.01, lng: 28.98 },
  { city: "Mumbai", country: "India", lat: 19.08, lng: 72.88 },
  { city: "Delhi", country: "India", lat: 28.61, lng: 77.21 },
  { city: "Bangkok", country: "Thailand", lat: 13.76, lng: 100.5 },
  { city: "Singapore", country: "Singapore", lat: 1.35, lng: 103.82 },
  { city: "Jakarta", country: "Indonesia", lat: -6.21, lng: 106.85 },
  { city: "Hong Kong", country: "Hong Kong", lat: 22.32, lng: 114.17 },
  { city: "Seoul", country: "South Korea", lat: 37.57, lng: 126.98 },
  { city: "Tokyo", country: "Japan", lat: 35.68, lng: 139.69 },
  { city: "Sydney", country: "Australia", lat: -33.87, lng: 151.21 },
  { city: "Auckland", country: "New Zealand", lat: -36.85, lng: 174.76 },
  { city: "Nairobi", country: "Kenya", lat: -1.29, lng: 36.82 },
  { city: "Reykjavík", country: "Iceland", lat: 64.15, lng: -21.94 },
  { city: "Kyiv", country: "Ukraine", lat: 50.45, lng: 30.52 },
];

const TYPES = ["silent", "guided", "sleep", "focus", "breathing"] as const;
export type SessionType = (typeof TYPES)[number];

export function randomType(): SessionType {
  return TYPES[Math.floor(Math.random() * TYPES.length)];
}

export function localHourOffset(cityLng: number): number {
  return ((cityLng / 180) * 12 + Date.now() / 3600000) % 24;
}
