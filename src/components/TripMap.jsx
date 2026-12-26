import { useEffect, useRef, useState } from "react";
import RouteLegend from "./RouteLegend.jsx";
import { FIT, boundsOf, pin, toGeoJson } from "../lib/map.js";
import { MAPBOX_TOKEN } from "../lib/mapbox.js";
import { mapStyle } from "../lib/mapStyle.js";
import { currentTheme } from "../lib/theme.js";

const PHILIPPINES = [[118, 5.5], [126.7, 18.7]];

function ZoomKey({ label, onClick, children }) {
  return (
    <button type="button" onClick={onClick} aria-label={label} className="key pointer-events-auto grid size-11 place-items-center">
      <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" aria-hidden="true">
        {children}
      </svg>
    </button>
  );
}

/**
 * The trip on a Mapbox map, with `children` laid over its top. `pins` are { letter, lon, lat }, and `line` a list of
 * { highway, points }, empty until there is a route. `still` keeps the view where it is when they change.
 * Ctrl-clicking the map calls `onAdd` with the point, and Alt-clicking a pin calls `onRemove` with its key.
 */
export default function TripMap({ line, pins, still, onAdd, onRemove, children }) {
  const box = useRef(null);
  const open = useRef(null);
  const live = useRef(null);
  const latest = useRef(null);
  const mapRef = useRef(null);
  const [status, setStatus] = useState("loading");
  latest.current = { line, pins, still, onAdd, onRemove };

  useEffect(() => {
    let gone = false;
    let map;
    let watcher;
    let ready = false;
    const fail = () => {
      if (!gone) setStatus("failed");
    };
    // Everything above the open part is under the overlay or clipped away.
    const covered = () => box.current.offsetHeight - open.current.offsetHeight;
    const fit = () => ({ ...FIT, padding: { ...FIT.padding, top: covered() + 28 } });

    (async () => {
      const [{ default: mapboxgl }] = await Promise.all([
        import("mapbox-gl"),
        import("mapbox-gl/mapbox-gl.css"),
        // The map draws its labels from this font once, so it has to be here first. Without it they fall back to sans-serif.
        document.fonts.load('700 1rem "Overpass Variable"').catch(() => {}),
      ]);
      if (gone) return;
      map = mapRef.current = new mapboxgl.Map({
        accessToken: MAPBOX_TOKEN,
        container: box.current,
        style: mapStyle(currentTheme(), latest.current.line),
        localFontFamily: '"Overpass Variable", sans-serif',
        bounds: PHILIPPINES,
        fitBoundsOptions: { padding: { top: covered(), right: 8, bottom: 8, left: 8 } },
        // One finger or the wheel scrolls the page, not the map.
        cooperativeGestures: true,
        pitchWithRotate: false,
        dragRotate: false,
        touchPitch: false,
        locale: { "Map.Title": "Map of your trip" },
      });
      map.touchZoomRotate.disableRotation();

      const markers = new Map();
      live.current = ({ line, pins, still }) => {
        // No source yet while a style loads; style.load draws the latest line.
        map.getSource("route")?.setData(toGeoJson(line));
        for (const [key, marker] of markers) {
          if (pins.some((p) => p.key === key)) continue;
          marker.remove();
          markers.delete(key);
        }
        for (const { key, letter, lon, lat } of pins) {
          let marker = markers.get(key);
          if (!marker) {
            const element = pin(letter);
            element.addEventListener("click", (e) => e.altKey && latest.current.onRemove(key));
            marker = new mapboxgl.Marker({ element }).setLngLat([lon, lat]).addTo(map);
            markers.set(key, marker);
          }
          marker.setLngLat([lon, lat]).getElement().textContent = letter;
        }
        if (still) return;
        const points = line.length ? line.flatMap((s) => s.points) : pins.map((p) => [p.lon, p.lat]);
        if (points.length) map.fitBounds(boundsOf(points), fit());
      };

      map.on("click", ({ lngLat, originalEvent: e }) => {
        // Macs turn Ctrl-click into a right-click, so Command does the same job there.
        if ((e.ctrlKey || e.metaKey) && !e.target.closest(".map-pin")) latest.current.onAdd({ lon: lngLat.lng, lat: lngLat.lat });
      });

      // A single missing tile also raises "error", so only what stops the first load counts as failure.
      map.on("error", (e) => {
        if (!ready) {
          console.warn("map failed to load:", e.error?.message);
          fail();
        }
      });
      map.on("style.load", () => {
        ready = true;
        live.current?.(latest.current);
        setStatus("ready");
      });

      let theme = currentTheme();
      watcher = new MutationObserver(() => {
        if (theme === currentTheme()) return;
        theme = currentTheme();
        map.setStyle(mapStyle(theme, latest.current.line));
      });
      watcher.observe(document.documentElement, { attributeFilter: ["data-theme"] });
    })().catch(fail);

    return () => {
      gone = true;
      live.current = null;
      mapRef.current = null;
      watcher?.disconnect();
      map?.remove();
    };
  }, []);

  useEffect(() => live.current?.(latest.current), [line, pins]);

  return (
    <figure>
      {/* Not clipped, so suggestions can hang past the map. */}
      <div className="relative rounded-lg border border-edge bg-tint">
        <div className="absolute inset-0 overflow-hidden rounded-[inherit]">
          {/* Resizing the map makes it flicker, so it is always as tall as the frame gets with every stop added. It hangs from
              the bottom, and a taller frame uncovers more of it. */}
          <div ref={box} className="absolute! inset-x-0 bottom-0 h-[56rem]" />
        </div>
        <div className="pointer-events-none relative z-10 p-3">
          {children}
        </div>
        <div ref={open} className="pointer-events-none relative flex h-72 items-end justify-end p-3 pb-10 sm:h-80">
          {status === "ready" ? (
            <div className="grid gap-2">
              <ZoomKey label="Zoom in" onClick={() => mapRef.current?.zoomIn()}>
                <path d="M10 3v14M3 10h14" />
              </ZoomKey>
              <ZoomKey label="Zoom out" onClick={() => mapRef.current?.zoomOut()}>
                <path d="M3 10h14" />
              </ZoomKey>
            </div>
          ) : (
            <p className="note m-auto px-3 text-center">
              {status === "loading" ? "Loading the map…" : "The map couldn't load. You can still search for a route or type the distance."}
            </p>
          )}
        </div>
      </div>
      {line.some((s) => s.highway) && <RouteLegend />}
    </figure>
  );
}
