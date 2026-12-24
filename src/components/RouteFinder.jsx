import { useEffect, useId, useRef, useState } from "react";
import PlaceField from "./PlaceField.jsx";
import RouteMap from "./RouteMap.jsx";
import { MAX_STOPS, distinct, geocode, drivingRoute, googleMapsUrl } from "../lib/route.js";
import { formatNumber } from "../lib/format.js";

/** Lets the user correct the place we matched, when the search found several. */
function Match({ label, places, index, onPick }) {
  const id = useId();
  if (places.length < 2)
    return (
      <p>
        <span className="font-semibold">{label}</span> {places[0].label}
      </p>
    );
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <select id={id} className="control text-base!" value={index} onChange={(e) => onPick(Number(e.target.value))}>
        {places.map((p, i) => (
          <option key={i} value={i}>{p.label}</option>
        ))}
      </select>
    </div>
  );
}

let lastKey = 0;
const blank = () => ({ key: ++lastKey, text: "", place: null });

/** A picked suggestion is exact. Typed text is searched, and may match several places. */
async function resolve({ text, place }, signal) {
  const found = place ? [place] : distinct(await geocode(text, signal));
  if (!found.length) throw new Error(`Couldn't find "${text}". Try adding the city.`);
  return { places: found, index: 0 };
}

const matchLabel = (i, count) => (i === 0 ? "Starting from" : i === count - 1 ? "Going to" : count === 3 ? "Stopping at" : `Stop ${i}`);

/**
 * Look up the one-way drive between two places, with stops if any, and pass its km, expressway km and traffic delay up.
 * `tolls` follows the expressway km, and `noTraffic` the minutes when there is no live traffic.
 */
export default function RouteFinder({
  onRoute,
  tolls = " (tolls not included)",
  noTraffic = " without traffic. Live traffic isn't available, so add minutes stuck in traffic under step 4.",
}) {
  // In driving order: start, any stops, destination.
  const [entries, setEntries] = useState(() => [blank(), blank()]);
  const [state, setState] = useState({ status: "idle" });
  const abort = useRef(null);
  const inputs = useRef(new Map());
  const focusNext = useRef(null);
  const loading = state.status === "loading";
  const last = entries.length - 1;
  const hasStops = entries.length > 2;
  const filled = entries.filter((e) => e.text.trim());

  // A new stop's box exists only after the render that adds it.
  useEffect(() => {
    if (focusNext.current === null) return;
    inputs.current.get(focusNext.current)?.focus();
    focusNext.current = null;
  }, [entries]);

  function addStop() {
    const stop = blank();
    focusNext.current = stop.key;
    setEntries((list) => [...list.slice(0, -1), stop, list.at(-1)]);
  }
  function removeStop(key) {
    setEntries((list) => list.filter((e) => e.key !== key));
    // The button just pressed is gone, so keep keyboard focus nearby.
    inputs.current.get(entries[last].key)?.focus();
  }
  const change = (key, value) => setEntries((list) => list.map((e) => (e.key === key ? { key, ...value } : e)));

  async function run(work) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState((s) => ({ ...s, status: "loading" }));
    try {
      const matches = await work(ctrl.signal);
      const places = matches.map((m) => m.places[m.index]);
      const next = { matches, places, ...(await drivingRoute(places, ctrl.signal)) };
      setState({ status: "done", ...next });
      onRoute(next);
    } catch (err) {
      if (err.name !== "AbortError") setState({ status: "error", message: err.message || "Lookup failed." });
    }
  }

  function find(e) {
    e.preventDefault();
    const missing = [entries[0], entries[last]].find((x) => !x.text.trim());
    if (missing) {
      abort.current?.abort();
      setState({ status: "error", message: missing === entries[0] ? "Enter a starting point." : "Enter a destination." });
      inputs.current.get(missing.key)?.focus();
      return;
    }
    // Stops left empty are skipped.
    run((signal) => Promise.all(filled.map((x) => resolve(x, signal))));
  }

  const rematch = (at, index) => run(async () => state.matches.map((m, i) => (i === at ? { ...m, index } : m)));

  const addStopControl =
    entries.length - 2 < MAX_STOPS ? (
      <button type="button" onClick={addStop} className={`key justify-self-start px-4 ${hasStops ? "" : "mt-3"}`}>
        {hasStops ? "Add another stop" : "Add a stop"}
      </button>
    ) : (
      <p className="note">That's the most stops one route can have.</p>
    );

  return (
    <form onSubmit={find} aria-label="Find route distance">
      <div className={`grid gap-3 ${hasStops ? "" : "sm:grid-cols-[1fr_1fr_auto] sm:items-end"}`}>
        {entries.map((entry, i) => {
          const stop = i > 0 && i < last;
          const label = i === 0 ? "From" : stop ? `Stop ${i}` : "To";
          return (
            <div key={entry.key} className="flex items-end gap-2">
              <PlaceField
                label={label}
                value={entry}
                onChange={(value) => change(entry.key, value)}
                inputRef={(el) => {
                  if (el) inputs.current.set(entry.key, el);
                  else inputs.current.delete(entry.key);
                }}
                placeholder={i === 0 ? "e.g. Cubao" : stop ? "e.g. SM North EDSA" : "e.g. Makati"}
                enterKeyHint={i === last ? "search" : "next"}
              />
              {stop && (
                <button type="button" onClick={() => removeStop(entry.key)} aria-label={`Remove stop ${i}`} className="key h-[2.875rem] px-3">
                  Remove
                </button>
              )}
            </div>
          );
        })}
        {hasStops && addStopControl}
        <button type="submit" disabled={loading} className="btn h-[2.875rem] disabled:opacity-70">
          {loading ? "Finding…" : "Find distance"}
        </button>
      </div>
      {!hasStops && addStopControl}
      <div aria-live="polite">
        {state.status === "error" && <p className="mt-2 text-sm font-semibold text-danger">{state.message}</p>}
        {state.status === "done" && (
          <p className="mt-3">
            <strong>{formatNumber(state.km, 1)} km</strong>
            {state.highwayKm >= 0.05 && <>, <strong>{formatNumber(state.highwayKm, 1)} km</strong> of it on expressways{tolls}</>}. About {Math.round(state.minutes)} min
            {state.delayMinutes === null
              ? noTraffic
              : `, ${Math.round(state.delayMinutes)} min of that from traffic right now.`}
            {state.places.length > 2 && " A round trip makes the same stops on the way back."}
          </p>
        )}
      </div>
      {state.line?.length > 0 && state.status !== "error" && <RouteMap line={state.line} places={state.places} />}
      {state.matches && state.status !== "error" && (
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          {state.matches.map((m, i) => (
            <Match key={i} label={matchLabel(i, state.matches.length)} places={m.places} index={m.index} onPick={(index) => rematch(i, index)} />
          ))}
        </div>
      )}
      {entries[0].text.trim() && entries[last].text.trim() && (state.status === "done" || state.status === "error") && (
        <p className="mt-3 text-sm">
          <a className="link" href={googleMapsUrl(filled.map((e) => e.text))} target="_blank" rel="noreferrer">
            Check on Google Maps
          </a>
        </p>
      )}
    </form>
  );
}
