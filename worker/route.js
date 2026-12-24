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

const MAX_STOPS = 5;

/** Parse the points between start and destination: "lon,lat;lon,lat". Returns null if any is bad or there are too many. */
export function parseStops(text) {
  if (!text) return [];
  const stops = text.split(";", MAX_STOPS + 1).map(parsePoint);
  return stops.length <= MAX_STOPS && stops.every(Boolean) ? stops : null;
}

const rad = (deg) => (deg * Math.PI) / 180;

function metresBetween(a, b) {
  const h =
    Math.sin(rad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(rad(b.longitude - a.longitude) / 2) ** 2;
  return 2 * 6371000 * Math.asin(Math.sqrt(h));
}

const lonLat = (p) => [Number(p.longitude.toFixed(5)), Number(p.latitude.toFixed(5))];

/** Split the points where the road changes to or from a motorway. Neighbouring pieces share a point, so the drawn line has no gaps. */
function toLine(points, isMotorway) {
  const line = [];
  for (let i = 0; i < points.length - 1; i++) {
    const highway = isMotorway[i];
    if (line.at(-1)?.highway !== highway) line.push({ highway, points: [lonLat(points[i])] });
    line.at(-1).points.push(lonLat(points[i + 1]));
  }
  return line;
}

/** TomTom marks motorway sections by point index only, so their length is measured along the points. */
export function summarize(route) {
  const { lengthInMeters, travelTimeInSeconds, noTrafficTravelTimeInSeconds } = route.summary;
  const points = route.legs.flatMap((leg) => leg.points);
  const isMotorway = points.map(() => false);
  let highway = 0;
  for (const s of route.sections ?? []) {
    if (s.sectionType !== "MOTORWAY") continue;
    for (let i = s.startPointIndex; i < s.endPointIndex; i++) {
      highway += metresBetween(points[i], points[i + 1]);
      isMotorway[i] = true;
    }
  }
  return {
    km: lengthInMeters / 1000,
    highwayKm: Math.min(highway, lengthInMeters) / 1000,
    minutes: travelTimeInSeconds / 60,
    delayMinutes: Math.max(0, travelTimeInSeconds - noTrafficTravelTimeInSeconds) / 60,
    line: toLine(points, isMotorway),
  };
}

export async function trafficRoute(points, key) {
  const params = new URLSearchParams({ key, traffic: "true", travelMode: "car", computeTravelTimeFor: "all", sectionType: "motorway" });
  const res = await fetch(`${TOMTOM}${points.map((p) => `${p.lat},${p.lon}`).join(":")}/json?${params}`, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`TomTom responded ${res.status}`);
  const route = (await res.json()).routes?.[0];
  if (!route) throw new Error("TomTom returned no route");
  return summarize(route);
}
