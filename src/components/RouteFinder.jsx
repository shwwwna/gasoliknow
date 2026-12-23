import { useId, useRef, useState } from "react";
import { geocode, drivingRoute, googleMapsUrl } from "../lib/route.js";
import { formatNumber } from "../lib/format.js";

/** Places with the same label can't be told apart in a list, so keep the best match of each. */
const distinct = (places) => places.filter((p, i) => places.findIndex((q) => q.label === p.label) === i);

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

/**
 * Look up the one-way drive between two places and pass its km, expressway km and traffic delay up.
 * `tolls` follows the expressway km, and `noTraffic` the minutes when there is no live traffic.
 */
export default function RouteFinder({
  onRoute,
  tolls = " (tolls not included)",
  noTraffic = " without traffic. Live traffic isn't available, so add minutes stuck in traffic under step 4.",
}) {
  const id = useId();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [state, setState] = useState({ status: "idle" });
  const abort = useRef(null);
  const fromRef = useRef(null);
  const toRef = useRef(null);
  const loading = state.status === "loading";

  async function run(work) {
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState((s) => ({ ...s, status: "loading" }));
    try {
      const next = await work(ctrl.signal);
      setState({ status: "done", ...next });
      onRoute(next);
    } catch (err) {
      if (err.name !== "AbortError") setState({ status: "error", message: err.message || "Lookup failed." });
    }
  }

  function find(e) {
    e.preventDefault();
    const missing = !from.trim() ? fromRef : !to.trim() ? toRef : null;
    if (missing) {
      abort.current?.abort();
      setState({ status: "error", message: missing === fromRef ? "Enter a starting point." : "Enter a destination." });
      missing.current.focus();
      return;
    }
    run(async (signal) => {
      const [a, b] = (await Promise.all([geocode(from, signal), geocode(to, signal)])).map(distinct);
      if (!a.length) throw new Error(`Couldn't find "${from}". Try adding the city.`);
      if (!b.length) throw new Error(`Couldn't find "${to}". Try adding the city.`);
      return { a, b, ia: 0, ib: 0, ...(await drivingRoute(a[0], b[0], signal)) };
    });
  }

  const rematch = (ia, ib) => run(async (signal) => ({ a: state.a, b: state.b, ia, ib, ...(await drivingRoute(state.a[ia], state.b[ib], signal)) }));

  return (
    <form onSubmit={find} aria-label="Find route distance">
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div>
          <label htmlFor={`${id}-from`} className="label">From</label>
          <input ref={fromRef} id={`${id}-from`} className="control" value={from} onChange={(e) => setFrom(e.target.value)} placeholder="e.g. Cubao" autoComplete="off" enterKeyHint="next" />
        </div>
        <div>
          <label htmlFor={`${id}-to`} className="label">To</label>
          <input ref={toRef} id={`${id}-to`} className="control" value={to} onChange={(e) => setTo(e.target.value)} placeholder="e.g. Makati" autoComplete="off" enterKeyHint="search" />
        </div>
        <button type="submit" disabled={loading} className="btn h-[2.875rem] disabled:opacity-70">
          {loading ? "Finding…" : "Find distance"}
        </button>
      </div>
      <div aria-live="polite">
        {state.status === "error" && <p className="mt-2 text-sm font-semibold text-danger">{state.message}</p>}
        {state.status === "done" && (
          <p className="mt-3">
            <strong>{formatNumber(state.km, 1)} km</strong>
            {state.highwayKm >= 0.05 && <>, <strong>{formatNumber(state.highwayKm, 1)} km</strong> of it on expressways{tolls}</>}. About {Math.round(state.minutes)} min
            {state.delayMinutes === null
              ? noTraffic
              : `, ${Math.round(state.delayMinutes)} min of that from traffic right now.`}
          </p>
        )}
      </div>
      {state.a && state.status !== "error" && (
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
          <Match label="Starting from" places={state.a} index={state.ia} onPick={(i) => rematch(i, state.ib)} />
          <Match label="Going to" places={state.b} index={state.ib} onPick={(i) => rematch(state.ia, i)} />
        </div>
      )}
      {from.trim() && to.trim() && (state.status === "done" || state.status === "error") && (
        <p className="mt-3 text-sm">
          <a className="link" href={googleMapsUrl(from, to)} target="_blank" rel="noreferrer">
            Check on Google Maps
          </a>
        </p>
      )}
    </form>
  );
}
