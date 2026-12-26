import { distinct, geocode, get } from "./route.js";

/** A public (pk.) token. It ends up in the page, so limit it to our domains in the Mapbox account. */
export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN ?? "";

const SEARCH = "https://api.mapbox.com/search/searchbox/v1/";
/** Everything but "category" and "country", which aren't places to drive to. */
const TYPES = "region,postcode,district,place,city,locality,neighborhood,block,street,address,poi";

// Mapbox bills a search session: the suggestions while typing plus the one place retrieved, tied by this id.
let session = null;

function label({ name, full_address: full, place_formatted: area }) {
  // An address already starts with its own name. A landmark's doesn't.
  const rest = full && !full.startsWith(name) ? full : area;
  return [name, rest].filter(Boolean).join(", ").replace(/, Philippines$/, "");
}

const PHOTON_WAIT_MS = 1500;

/**
 * Suggestions as { label, mapboxId, session }. They have no coordinates until locate() gets them.
 * Places named exactly as typed come first. Mapbox lacks some districts, such as Cubao, so Photon fills in for those
 * and answers alone when Mapbox finds nothing.
 */
export async function suggest(query, signal) {
  session ??= crypto.randomUUID();
  const used = session;
  const params = new URLSearchParams({ q: query.slice(0, 256), country: "PH", language: "en", limit: "5", types: TYPES, session_token: used, access_token: MAPBOX_TOKEN });
  const [res, fromPhoton] = await Promise.all([
    get(`${SEARCH}suggest?${params}`, signal, "place search"),
    geocode(query, AbortSignal.any([signal, AbortSignal.timeout(PHOTON_WAIT_MS)])).catch(() => []),
  ]);
  signal.throwIfAborted();
  if (!res.ok) throw new Error(`Place search failed (${res.status}).`);
  const { suggestions = [] } = await res.json();
  if (!suggestions.length) return geocode(query, signal);
  const found = suggestions.map((s) => ({ label: label(s), mapboxId: s.mapbox_id, session: used }));
  const exact = (p) => p.label.split(", ")[0].toLowerCase() === query.toLowerCase();
  const named = found.some(exact) ? found.filter(exact) : fromPhoton.filter(exact).slice(0, 1);
  return distinct([...named, ...found]);
}

/** A point clicked on the map. It goes by its coordinates until locate() names it. */
export const dropped = ({ lon, lat }) => ({ label: `${lat.toFixed(5)}, ${lon.toFixed(5)}`, lon, lat, dropped: true, unnamed: true });

/** Name a clicked point after its street. The point itself stays where it was clicked. */
async function nameOf(place, signal) {
  const params = new URLSearchParams({ longitude: place.lon, latitude: place.lat, language: "en", limit: "1", types: "address,street,locality,place,city", access_token: MAPBOX_TOKEN });
  try {
    const res = await get(`${SEARCH}reverse?${params}`, signal, "place search");
    const found = res.ok && (await res.json()).features?.[0]?.properties;
    return { ...place, label: found ? label(found) : place.label, unnamed: false };
  } catch {
    // The coordinates are name enough to route with.
    signal.throwIfAborted();
    return place;
  }
}

/** Add lon and lat to a suggestion, or a name to a clicked point. */
export async function locate(place, signal) {
  if (place.unnamed) return nameOf(place, signal);
  if (place.lon !== undefined) return place;
  if (session === place.session) session = null;
  const params = new URLSearchParams({ session_token: place.session, access_token: MAPBOX_TOKEN });
  const res = await get(`${SEARCH}retrieve/${encodeURIComponent(place.mapboxId)}?${params}`, signal, "place search");
  if (!res.ok) throw new Error(`Place search failed (${res.status}).`);
  const point = (await res.json()).features?.[0]?.geometry?.coordinates;
  if (!point) throw new Error(`Couldn't locate "${place.label}". Try another suggestion.`);
  return { label: place.label, lon: point[0], lat: point[1] };
}