/**
 * Driving route with live traffic from TomTom, called from the Worker so the key stays private.
 * https://docs.tomtom.com/routing-api/documentation/tomtom-maps/calculate-route
 */
const TOMTOM = "https://api.tomtom.com/routing/1/calculateRoute/";

/** Parse "lon,lat". Returns null unless it is a point in the Philippines, so the key can't be used for other routes. */
export function parsePoint(text) {
  const m = /^(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)$/.exec(text ?? "");
  if (!m) return null;
  const [lon, lat] = [Number(m[1]), Number(m[2])];
  return lon >= 116.9 && lon <= 126.7 && lat >= 4.5 && lat <= 21.2 ? { lon, lat } : null;
}

const rad = (deg) => (deg * Math.PI) / 180;

function metresBetween(a, b) {
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

/** TomTom marks motorway sections by point index only, so their length is measured along the points. */
export function summarize(route) {
  const { lengthInMeters, travelTimeInSeconds, noTrafficTravelTimeInSeconds } = route.summary;
  const points = route.legs.flatMap((leg) => leg.points);
  let highway = 0;
  for (const s of route.sections ?? []) {
    if (s.sectionType !== "MOTORWAY") continue;
    for (let i = s.startPointIndex; i < s.endPointIndex; i++) highway += metresBetween(points[i], points[i + 1]);
  }
  return {
    km: lengthInMeters / 1000,
    highwayKm: Math.min(highway, lengthInMeters) / 1000,
    minutes: travelTimeInSeconds / 60,
    delayMinutes: Math.max(0, travelTimeInSeconds - noTrafficTravelTimeInSeconds) / 60,
  };
}

export async function trafficRoute(from, to, key) {
  const params = new URLSearchParams({ key, traffic: "true", travelMode: "car", computeTravelTimeFor: "all", sectionType: "motorway" });
  const res = await fetch(`${TOMTOM}${from.lat},${from.lon}:${to.lat},${to.lon}/json?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`TomTom responded ${res.status}`);
  const route = (await res.json()).routes?.[0];
  if (!route) throw new Error("TomTom returned no route");
  return summarize(route);
}
