/**
 * Route distance, expressway share and traffic delay:
 *  - Photon (komoot) for place search, limited to the Philippines. It knows malls, terminals and other landmarks
 *  - our Worker's /api/route (TomTom) for a route with live traffic, when a key is set
 *  - OSRM public demo server otherwise: distance and expressways, no traffic
 * Photon and OSRM are best-effort community services with fair-use limits; callers should
 * fall back to the Google Maps link on failure.
 */
const PH_BBOX = "116.9,4.5,126.7,21.2";
/** The Worker refuses more than this. */
export const MAX_STOPS = 5;
const PHOTON = "https://photon.komoot.io/api/";
const OSRM = "https://router.project-osrm.org/route/v1/driving/";

function label(p) {
  const { name, street, city, county, state } = p.properties ?? {};
  return [name ?? street, city ?? county, state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
}

/** fetch() that turns network failures into a message a person can act on. */
export async function get(url, signal, what) {
  let res;
  try {
    res = await fetch(url, { signal });
  } catch (e) {
    if (e.name === "AbortError") throw e;
    throw new Error(`Couldn't reach the ${what} service. Check your connection or use Google Maps.`);
  }
  if (res.status === 429) throw new Error(`The free ${what} service is busy. Try again in a minute.`);
  return res;
}

/** Places with the same label can't be told apart in a list, so keep the best match of each. */
export const distinct = (places) => places.filter((p, i) => places.findIndex((q) => q.label === p.label) === i);

export async function geocode(query, signal) {
  const url = `${PHOTON}?${new URLSearchParams({ q: query, limit: "5", lang: "en", bbox: PH_BBOX })}`;
  const res = await get(url, signal, "place search");
  if (!res.ok) throw new Error(`Place search failed (${res.status}).`);
  const data = await res.json();
  return (data.features ?? []).map((f) => ({ label: label(f) || query, lon: f.geometry.coordinates[0], lat: f.geometry.coordinates[1] }));
}

/** OSM gives Philippine expressways E-numbers (E1, E2...). The name covers any without one. */
function isExpressway(step) {
  return /(^|;)\s*E\d/.test(step.ref ?? "") || /expressway|tollway|skyway/i.test(step.name ?? "");
}

const lonLat = (p) => `${p.lon},${p.lat}`;

/** The Worker's route with live traffic, or null when it isn't available. */
async function trafficRoute(points, signal) {
  const all = points.map(lonLat);
  const params = { from: all[0], to: all.at(-1), ...(all.length > 2 && { via: all.slice(1, -1).join(";") }) };
  try {
    const res = await fetch(`/api/route?${new URLSearchParams(params)}`, { signal });
    return res.ok ? await res.json() : null;
  } catch (e) {
    if (e.name === "AbortError") throw e;
    return null;
  }
}

/** Join steps into as few { highway, points } pieces as possible, for drawing. */
function toLine(steps) {
  const line = [];
  for (const step of steps) {
    const points = step.geometry?.coordinates ?? [];
    if (!points.length) continue;
    const highway = isExpressway(step);
    const last = line.at(-1);
    if (last?.highway === highway) last.points.push(...points);
    else line.push({ highway, points: [...points] });
  }
  return line;
}

/**
 * Returns { km, highwayKm, minutes, delayMinutes, line } for the fastest driving route
 * through the points in order: start, any stops, destination.
 * km is the whole route, highwayKm the expressway part of it. delayMinutes is null without live traffic.
 * line is the path to draw: [{ highway, points: [lon, lat][] }].
 */
export async function drivingRoute(points, signal) {
  const live = await trafficRoute(points, signal);
  if (live) return live;
  const url = `${OSRM}${points.map(lonLat).join(";")}?overview=false&steps=true&geometries=geojson`;
  const res = await get(url, signal, "routing");
  if (!res.ok) throw new Error(`Route lookup failed (${res.status}).`);
  const data = await res.json();
  const route = data.routes?.[0];
  if (data.code !== "Ok" || !route) throw new Error("No driving route found between those places.");
  const steps = (route.legs ?? []).flatMap((leg) => leg.steps ?? []);
  const highway = steps.filter(isExpressway).reduce((sum, s) => sum + s.distance, 0);
  return { km: route.distance / 1000, highwayKm: highway / 1000, minutes: route.duration / 60, delayMinutes: null, line: toLine(steps) };
}

/** `names` are the places in order: start, any stops, destination. */
export function googleMapsUrl(names) {
  const stops = names.slice(1, -1).join("|");
  const params = { api: "1", origin: names[0], destination: names.at(-1), ...(stops && { waypoints: stops }), travelmode: "driving" };
  return `https://www.google.com/maps/dir/?${new URLSearchParams(params)}`;
}
