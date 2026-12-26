/** Map helpers shared by the MapLibre and Mapbox maps. */
export const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();

/** `line` is a list of { highway, points: [lon, lat][] }. */
export const toGeoJson = (line) => ({
  type: "FeatureCollection",
  features: line.map(({ highway, points }) => ({
    type: "Feature",
    properties: { highway },
    geometry: { type: "LineString", coordinates: points },
  })),
});

export function boundsOf(points) {
  const [lons, lats] = [0, 1].map((i) => points.map((p) => p[i]));
  const min = (a) => a.reduce((x, y) => Math.min(x, y));
  const max = (a) => a.reduce((x, y) => Math.max(x, y));
  return [[min(lons), min(lats)], [max(lons), max(lats)]];
}

/** The extra room at the bottom keeps the last pin clear of the map credits. */
export const FIT = { padding: { top: 44, right: 44, bottom: 76, left: 44 }, maxZoom: 15 };

/** A, B, C... in route order. */
export const pinLetter = (i) => String.fromCharCode(65 + i);

export function pin(letter) {
  const el = document.createElement("div");
  el.className = "map-pin";
  el.textContent = letter;
  return el;
}