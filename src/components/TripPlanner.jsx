import { useEffect, useMemo, useRef, useState } from "react";
import PlaceField from "./PlaceField.jsx";
import RouteSummary from "./RouteSummary.jsx";
import TripMap from "./TripMap.jsx";
import { pinLetter } from "../lib/map.js";
import { dropped, locate, suggest } from "../lib/mapbox.js";
import { MAX_STOPS, drivingRoute, googleMapsUrl } from "../lib/route.js";
import { blank, useEntries } from "../lib/useEntries.js";
import { useRowDrag } from "../lib/useRowDrag.js";

const NO_LINE = [];

/** What a box is called at its place in the order. */
const boxName = (i, count) => (i === 0 ? "From" : i === count - 1 ? "To" : `Stop ${i}`);

/** Typed text that wasn't picked from the list takes the best match. */
async function resolve(entry, signal) {
  if (!entry.text.trim()) return entry;
  const place = entry.place ?? (await suggest(entry.text.trim(), signal))[0];
  if (!place) throw new Error(`Couldn't find "${entry.text}". Try adding the city.`);
  const located = await locate(place, signal);
  return { ...entry, text: located.label, place: located };
}

/** Stacked place boxes laid over a Mapbox map. Finds the one-way drive once both ends are picked, and passes it up. */
export default function TripPlanner({ onRoute }) {
  const { entries, setEntries, addStop, removeStop, inputRef, focus } = useEntries();
  const [state, setState] = useState({ status: "idle" });
  const [moved, setMoved] = useState("");
  const abort = useRef(null);
  const { list, handle } = useRowDrag(move);
  const last = entries.length - 1;
  const filled = entries.filter((e) => e.text.trim());
  const loading = state.status === "loading";
  const pins = useMemo(
    () => entries.flatMap(({ key, place }, i) => (place?.lon === undefined ? [] : [{ key, letter: pinLetter(i), lon: place.lon, lat: place.lat }])),
    [entries],
  );

  useEffect(() => () => abort.current?.abort(), []);

  /** `still` leaves the map view alone, for changes made on the map itself. */
  async function run(list, still = false) {
    abort.current?.abort();
    const { signal } = (abort.current = new AbortController());
    // The old route stays up until the new one replaces it, unless the view is about to move.
    setState((s) => ({ status: "loading", still, route: still ? s.route : undefined }));
    try {
      const located = await Promise.all(list.map((e) => resolve(e, signal)));
      if (signal.aborted) return;
      // By key, so a stop added meanwhile stays.
      setEntries((now) => now.map((e) => located.find((l) => l.key === e.key) ?? e));
      if (!located[0].place || !located.at(-1).place) {
        setState({ status: "idle", still });
        return;
      }
      const route = await drivingRoute(located.flatMap((e) => e.place ?? []), signal);
      if (signal.aborted) return;
      setState({ status: "done", route, still });
      onRoute(route);
    } catch (err) {
      if (!signal.aborted) setState({ status: "error", message: err.message || "Lookup failed." });
    }
  }

  function change(key, value) {
    const next = entries.map((e) => (e.key === key ? { key, ...value } : e));
    setEntries(next);
    if (value.place) {
      run(next);
      return;
    }
    // The route shown no longer matches the boxes.
    abort.current?.abort();
    setState({ status: "idle" });
  }

  function remove(key) {
    const removed = entries.find((e) => e.key === key);
    removeStop(key);
    if (removed.text.trim()) run(entries.filter((e) => e.key !== key));
  }

  /** A click on the map fills the first empty box, start and destination first, or else adds a stop before the destination. */
  function addAt(point) {
    const place = dropped(point);
    const empty = [entries[0], entries[last], ...entries].find((e) => !e.text.trim());
    if (!empty && entries.length - 2 >= MAX_STOPS) return;
    const target = empty ?? blank();
    const filledIn = { ...target, text: place.label, place };
    const next = empty ? entries.map((e) => (e === empty ? filledIn : e)) : [...entries.slice(0, -1), filledIn, entries[last]];
    setEntries(next);
    run(next, true);
  }

  /** Any pin can go. A trip keeps two boxes, so with no stops the box is emptied instead. */
  function removePin(key) {
    const next = entries.length > 2 ? entries.filter((e) => e.key !== key) : entries.map((e) => (e.key === key ? { key, text: "", place: null } : e));
    setEntries(next);
    run(next, true);
  }

  function move(key, to) {
    const next = entries.filter((e) => e.key !== key);
    next.splice(to, 0, entries.find((e) => e.key === key));
    setEntries(next);
    setMoved(`Moved to ${boxName(to, next.length)}`);
    run(next, true);
  }

  function find(e) {
    e.preventDefault();
    const missing = [entries[0], entries[last]].find((x) => !x.text.trim());
    if (missing) {
      abort.current?.abort();
      setState({ status: "error", message: missing === entries[0] ? "Enter a starting point." : "Enter a destination." });
      focus(missing.key);
      return;
    }
    run(entries);
  }

  return (
    <form onSubmit={find} aria-label="Find route distance">
      <TripMap line={state.route?.line ?? NO_LINE} pins={pins} still={state.still} onAdd={addAt} onRemove={removePin}>
        <div ref={list} className="pointer-events-auto relative divide-y divide-line rounded-lg border border-edge bg-panel shadow-lg">
          {entries.map((entry, i) => {
            const stop = i > 0 && i < last;
            return (
              <div key={entry.key} className="trip-row flex items-center gap-2 py-1 pr-3">
                <button
                  type="button"
                  {...handle(entry.key)}
                  aria-label={`Reorder ${boxName(i, entries.length)}`}
                  title="Drag to reorder"
                  className="flex shrink-0 cursor-grab! touch-none items-center gap-1.5 pl-3 active:translate-none! active:cursor-grabbing!"
                >
                  <svg viewBox="0 0 6 14" className="h-3.5 w-1.5 text-muted" fill="currentColor" aria-hidden="true">
                    {[2, 7, 12].map((y) => [1, 5].map((x) => <circle key={`${x}${y}`} cx={x} cy={y} r="1" />))}
                  </svg>
                  <span className="map-pin">{pinLetter(i)}</span>
                </button>
                <PlaceField
                  stacked
                  label={boxName(i, entries.length)}
                  value={entry}
                  search={suggest}
                  onChange={(value) => change(entry.key, value)}
                  inputRef={inputRef(entry.key)}
                  placeholder={i === 0 ? "e.g. Cubao" : stop ? "e.g. SM North EDSA" : "e.g. Makati"}
                  enterKeyHint={i === last ? "search" : "next"}
                />
                {stop && (
                  <button type="button" onClick={() => remove(entry.key)} aria-label={`Remove stop ${i}`} className="grid size-11 shrink-0 place-items-center text-muted hover:text-ink">
                    <svg viewBox="0 0 20 20" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
                      <path d="M4 4l12 12M16 4L4 16" />
                    </svg>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-3 *:pointer-events-auto">
          <button type="submit" disabled={loading} className="btn disabled:opacity-70">
            {loading ? "Finding…" : "Find distance"}
          </button>
          {entries.length - 2 < MAX_STOPS ? (
            <button type="button" onClick={addStop} className="key px-4">
              Add a stop
            </button>
          ) : (
            <p className="note rounded-lg bg-panel px-3 py-2">That's the most stops one route can have.</p>
          )}
        </div>
      </TripMap>
      <p className="note mt-2 hidden pointer-fine:block">Ctrl-click the map (⌘ on a Mac) to add a stop. Alt-click a pin to remove it. Drag a letter in the list to reorder.</p>
      <span role="status" className="sr-only">{moved}</span>
      <div aria-live="polite">
        {state.status === "error" && <p className="mt-3 text-sm font-semibold text-danger">{state.message}</p>}
        {state.route && (
          <div className={loading ? "opacity-60" : ""}>
            <RouteSummary route={state.route} stops={filled.length > 2} />
          </div>
        )}
      </div>
      {entries[0].text.trim() && entries[last].text.trim() && (state.route || state.status === "error") && (
        <p className="mt-3 text-sm">
          <a className="link" href={googleMapsUrl(filled.map(({ text, place }) => (place?.dropped ? `${place.lat},${place.lon}` : text)))} target="_blank" rel="noreferrer">
            Check on Google Maps
          </a>
        </p>
      )}
    </form>
  );
}