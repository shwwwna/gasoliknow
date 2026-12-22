import { useRef, useState } from "react";
import { geocode, drivingRoute, googleMapsUrl } from "../lib/route.js";
import { formatNumber } from "../lib/format.js";

const inputCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 outline-none placeholder:text-stone-500 dark:placeholder:text-stone-400 focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";

/** Look up one-way driving distance between two places and pass the km up. */
export default function RouteFinder({ onDistance }) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [state, setState] = useState({ status: "idle" });
  const abort = useRef(null);

  async function find(e) {
    e.preventDefault();
    if (!from.trim() || !to.trim()) return;
    abort.current?.abort();
    const ctrl = (abort.current = new AbortController());
    setState({ status: "loading" });
    try {
      const [a, b] = await Promise.all([geocode(from, ctrl.signal), geocode(to, ctrl.signal)]);
      if (!a.length) throw new Error(`Couldn't find "${from}".`);
      if (!b.length) throw new Error(`Couldn't find "${to}".`);
      const route = await drivingRoute(a[0], b[0], ctrl.signal);
      setState({ status: "done", from: a[0].label, to: b[0].label, ...route });
      onDistance(route.km.toFixed(1));
    } catch (err) {
      if (err.name !== "AbortError") setState({ status: "error", message: err.message || "Lookup failed." });
    }
  }

  return (
    <form onSubmit={find} className="space-y-2" aria-label="Find route distance">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <input className={inputCls} value={from} onChange={(e) => setFrom(e.target.value)} placeholder="From, e.g. Cubao" aria-label="Starting point" />
        <input className={inputCls} value={to} onChange={(e) => setTo(e.target.value)} placeholder="To, e.g. Makati" aria-label="Destination" />
        <button
          type="submit"
          disabled={state.status === "loading" || !from.trim() || !to.trim()}
          className="rounded-lg bg-stone-900 px-4 py-2 text-sm font-medium text-white hover:bg-stone-700 disabled:opacity-40 dark:bg-stone-100 dark:text-stone-900 dark:hover:bg-white"
        >
          {state.status === "loading" ? "Finding…" : "Get km"}
        </button>
      </div>
      <div aria-live="polite" className="text-xs text-stone-500 dark:text-stone-400">
        {state.status === "done" && (
          <p>
            <span className="font-medium text-stone-700 dark:text-stone-200">{formatNumber(state.km, 1)} km</span>, about {Math.round(state.minutes)} min without traffic.{" "}
            {state.from} → {state.to}. Wrong place? Add the city to your search.
          </p>
        )}
        {state.status === "error" && <p className="text-red-600 dark:text-red-400">{state.message}</p>}
        {from.trim() && to.trim() && state.status !== "loading" && (
          <a className="inline-flex min-h-11 items-center underline hover:text-amber-600" href={googleMapsUrl(from, to)} target="_blank" rel="noreferrer">
            Check on Google Maps
          </a>
        )}
      </div>
    </form>
  );
}
