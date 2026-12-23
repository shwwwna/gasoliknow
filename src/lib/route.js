/**
 * Route distance, expressway share and traffic delay:
 *  - Photon (komoot) for geocoding, biased to the Philippines
 *  - our Worker's /api/route (TomTom) for a route with live traffic, when a key is set
 *  - OSRM public demo server otherwise: distance and expressways, no traffic
 * Photon and OSRM are best-effort community services with fair-use limits; callers should
 * fall back to the Google Maps link on failure.
 */
const PH_BBOX = "116.9,4.5,126.7,21.2";
const PHOTON = "https://photon.komoot.io/api/";
const OSRM = "https://router.project-osrm.org/route/v1/driving/";

function label(p) {
  const { name, street, city, county, state } = p.properties ?? {};
  return [name ?? street, city ?? county, state].filter(Boolean).filter((v, i, a) => a.indexOf(v) === i).join(", ");
}

/** fetch() that turns network failures into a message a person can act on. */
async function get(url, signal, what) {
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

/** The Worker's route with live traffic, or null when it isn't available. */
async function trafficRoute(from, to, signal) {
  try {
    const res = await fetch(`/api/route?${new URLSearchParams({ from: `${from.lon},${from.lat}`, to: `${to.lon},${to.lat}` })}`, { signal });
    return res.ok ? await res.json() : null;
  } catch (e) {
    if (e.name === "AbortError") throw e;
    return null;
  }
}

/**
 * Returns { km, highwayKm, minutes, delayMinutes } for the fastest driving route between two points.
 * km is the whole route, highwayKm the expressway part of it. delayMinutes is null without live traffic.
 */
export async function drivingRoute(from, to, signal) {
  const live = await trafficRoute(from, to, signal);
  if (live) return live;
  const url = `${OSRM}${from.lon},${from.lat};${to.lon},${to.lat}?overview=false&steps=true`;
  const res = await get(url, signal, "routing");
  if (!res.ok) throw new Error(`Route lookup failed (${res.status}).`);
  const data = await res.json();
  const route = data.routes?.[0];
  if (data.code !== "Ok" || !route) throw new Error("No driving route found between those places.");
  const steps = (route.legs ?? []).flatMap((leg) => leg.steps ?? []);
  const highway = steps.filter(isExpressway).reduce((sum, s) => sum + s.distance, 0);
  return { km: route.distance / 1000, highwayKm: highway / 1000, minutes: route.duration / 60, delayMinutes: null };
}

export function googleMapsUrl(from, to) {
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", origin: from, destination: to, travelmode: "driving" })}`;
}
