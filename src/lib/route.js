/**
 * Free, keyless route distance using OpenStreetMap services:
 *  - Photon (komoot) for geocoding, biased to the Philippines
 *  - OSRM public demo server for driving distance
 * Both are best-effort community services with fair-use limits; callers should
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

/** Returns { km, minutes } for the fastest driving route between two points. */
export async function drivingRoute(from, to, signal) {
  const url = `${OSRM}${from.lon},${from.lat};${to.lon},${to.lat}?overview=false`;
  const res = await get(url, signal, "routing");
  if (!res.ok) throw new Error(`Route lookup failed (${res.status}).`);
  const data = await res.json();
  const route = data.routes?.[0];
  if (data.code !== "Ok" || !route) throw new Error("No driving route found between those places.");
  return { km: route.distance / 1000, minutes: route.duration / 60 };
}

export function googleMapsUrl(from, to) {
  return `https://www.google.com/maps/dir/?${new URLSearchParams({ api: "1", origin: from, destination: to, travelmode: "driving" })}`;
}
