import { useEffect, useRef, useState } from "react";
// MapLibre looks for its worker beside its own file, which bundling moves, so Vite builds it and hands over the address.
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { currentTheme } from "../lib/theme.js";

const cssColor = (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim();
const styleUrl = () => `https://tiles.openfreemap.org/styles/${currentTheme() === "dark" ? "dark" : "positron"}`;

/** Recolour the plain OpenFreeMap style with the page's own colours, so the map belongs to the page in both themes. */
function tint(map) {
  const fills = { background: "--panel-low", water: "--line" };
  for (const { id, type } of map.getStyle().layers) {
    if (fills[id]) map.setPaintProperty(id, `${type}-color`, cssColor(fills[id]));
    if (type === "symbol") {
      map.setPaintProperty(id, "text-color", cssColor("--muted"));
      map.setPaintProperty(id, "text-halo-color", cssColor("--panel-low"));
    }
  }
}

const toGeoJson = (line) => ({
  type: "FeatureCollection",
  features: line.map(({ highway, points }) => ({
    type: "Feature",
    properties: { highway },
    geometry: { type: "LineString", coordinates: points },
  })),
});

function boundsOf(line) {
  const points = line.flatMap((s) => s.points);
  const [lons, lats] = [0, 1].map((i) => points.map((p) => p[i]));
  const min = (a) => a.reduce((x, y) => Math.min(x, y));
  const max = (a) => a.reduce((x, y) => Math.max(x, y));
  return [[min(lons), min(lats)], [max(lons), max(lats)]];
}
/** The extra room at the bottom keeps the last pin clear of the map credits. */
const FIT = { padding: { top: 44, right: 44, bottom: 76, left: 44 }, maxZoom: 15 };

/** Draw the route over every road and under the place names. Colours are page tokens too, so the expressway turns green on /ev. */
function addRoute(map, line) {
  // The dark style has some symbols among its roads, so look for the first label after the last road.
  const { layers } = map.getStyle();
  const firstLabel = layers[layers.findLastIndex((l) => l.type !== "symbol") + 1]?.id;
  map.addSource("route", { type: "geojson", data: toGeoJson(line) });
  const add = (id, color, width, filter) =>
    map.addLayer(
      {
        id,
        type: "line",
        source: "route",
        ...(filter && { filter }),
        layout: { "line-cap": "round", "line-join": "round" },
        paint: { "line-color": cssColor(color), "line-width": width },
      },
      firstLabel,
    );
  add("route-edge", "--panel", 10);
  add("route-road", "--ink", 4, ["!", ["get", "highway"]]);
  add("route-expressway", "--action", 7, ["get", "highway"]);
}

/** A, B, C... in route order. */
const pinLetter = (i) => String.fromCharCode(65 + i);

function pin(letter) {
  const el = document.createElement("div");
  el.className = "map-pin";
  el.textContent = letter;
  return el;
}

/**
 * The route on a map: MapLibre with free OpenFreeMap tiles, no key needed. `line` is a list of { highway, points: [lon, lat][] }, and `places` the start,
 * stops and destination, pinned A, B, C in that order.
 * The library is large, so it loads only when a route is shown.
 */
export default function RouteMap({ line, places }) {
  const box = useRef(null);
  const live = useRef(null);
  const latest = useRef(null);
  const [status, setStatus] = useState("loading");
  latest.current = { line, places };

  useEffect(() => {
    let gone = false;
    let map;
    let watcher;
    let ready = false;
    const fail = () => {
      if (!gone) setStatus("failed");
    };

    (async () => {
      const [maplibre] = await Promise.all([import("maplibre-gl"), import("maplibre-gl/dist/maplibre-gl.css")]);
      if (gone) return;
      maplibre.setWorkerUrl(workerUrl);
      map = new maplibre.Map({
        container: box.current,
        style: styleUrl(),
        bounds: boundsOf(latest.current.line),
        fitBoundsOptions: FIT,
        // One finger or the wheel scrolls the page, not the map.
        cooperativeGestures: true,
        pitchWithRotate: false,
        dragRotate: false,
        locale: { "Map.Title": "Map of your route" },
      });
      map.touchZoomRotate.disableRotation();
      map.addControl(new maplibre.NavigationControl({ showCompass: false }), "top-right");
      let markers = [];
      const place = ({ places }) => {
        for (const m of markers) m.remove();
        markers = places.map((p, i) => new maplibre.Marker({ element: pin(pinLetter(i)) }).setLngLat([p.lon, p.lat]).addTo(map));
      };
      place(latest.current);

      // A single missing tile also raises "error", so only what stops the first load counts as failure.
      map.on("error", (e) => {
        if (!ready) {
          console.warn("map failed to load:", e.error?.message);
          fail();
        }
      });
      // Runs for the first style and again after each theme change, which replaces every layer.
      map.on("style.load", () => {
        ready = true;
        tint(map);
        addRoute(map, latest.current.line);
        setStatus("ready");
      });
      live.current = (next) => {
        // Before the style loads there is no source yet; style.load draws the latest line.
        map.getSource("route")?.setData(toGeoJson(next.line));
        place(next);
        map.fitBounds(boundsOf(next.line), FIT);
      };
      let theme = currentTheme();
      watcher = new MutationObserver(() => {
        if (theme === currentTheme()) return;
        theme = currentTheme();
        map.setStyle(styleUrl(), { diff: false });
      });
      watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    })().catch(fail);

    return () => {
      gone = true;
      live.current = null;
      watcher?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => live.current?.({ line, places }), [line, places]);

  if (status === "failed") return <p className="note mt-3">The map couldn't load. Your distance is still filled in.</p>;
  return (
    <figure className="mt-4">
      <div className="relative h-72 overflow-hidden rounded-lg border border-edge bg-tint sm:h-80">
        <div ref={box} className="absolute! inset-0" />
        {status === "loading" && <p className="note absolute inset-0 grid place-items-center">Loading the map…</p>}
      </div>
      {line.some((s) => s.highway) && (
        <figcaption className="note mt-2 flex flex-wrap gap-x-5 gap-y-1">
          <span className="flex items-center gap-2"><span className="h-1 w-6 rounded-full bg-ink" />City and regular roads</span>
          <span className="flex items-center gap-2"><span className="h-2 w-6 rounded-full bg-action" />Expressway</span>
        </figcaption>
      )}
    </figure>
  );
}
