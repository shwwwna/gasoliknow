import { useEffect, useMemo, useState } from "react";
import Card from "./components/Card.jsx";
import Field from "./components/Field.jsx";
import RouteFinder from "./components/RouteFinder.jsx";
import CarProfiles from "./components/CarProfiles.jsx";
import PriceChips from "./components/PriceChips.jsx";
import Results from "./components/Results.jsx";
import Sources from "./components/Sources.jsx";
import Disclosure from "./components/Disclosure.jsx";
import CarLookup from "./components/CarLookup.jsx";
import FullTankCheck from "./components/FullTankCheck.jsx";
import Budget from "./components/Budget.jsx";
import { formatPeso } from "./lib/format.js";
import { computeTrip, validate, toNumber } from "./lib/calc.js";
import { DEFAULT_INPUT } from "./lib/defaults.js";
import { decodeInput, encodeInput } from "./lib/share.js";
import { load, save } from "./lib/storage.js";
import { fetchPrices } from "./lib/prices.js";

function initialState() {
  const stored = load();
  const fromUrl = decodeInput(window.location.search);
  const hasUrl = Object.keys(fromUrl).length > 0;
  return {
    input: { ...DEFAULT_INPUT, ...(hasUrl ? fromUrl : stored.input ?? {}) },
    cars: stored.cars,
    hasUrl,
  };
}

export default function App() {
  const [init] = useState(initialState);
  const [input, setInput] = useState(init.input);
  const [cars, setCars] = useState(init.cars);
  const [prices, setPrices] = useState(null);
  const [shareLabel, setShareLabel] = useState("Share");
  const [moreOpen, setMoreOpen] = useState(
    () => toNumber(init.input.distanceHighway) > 0 || toNumber(init.input.minutesIdle) > 0 || toNumber(init.input.tolls) > 0 || toNumber(init.input.parking) > 0,
  );

  const errors = useMemo(() => validate(input), [input]);
  const result = useMemo(() => computeTrip(input), [input]);
  const set = (name, value) => setInput((prev) => ({ ...prev, [name]: value }));

  const apply = (patch) => setInput((prev) => ({ ...prev, ...patch }));

  useEffect(() => save({ input, cars }), [input, cars]);

  // A shared link is a one-off view: strip the query once loaded so reloads use saved settings.
  useEffect(() => {
    if (init.hasUrl) window.history.replaceState(null, "", window.location.pathname);
  }, [init.hasUrl]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchPrices(ctrl.signal).then(setPrices, () => {});
    return () => ctrl.abort();
  }, []);

  async function share() {
    const qs = encodeInput(input);
    const url = `${window.location.origin}${window.location.pathname}${qs ? `?${qs}` : ""}`;
    try {
      if (navigator.share && matchMedia("(pointer: coarse)").matches) {
        await navigator.share({ title: "GasoliKnow trip cost", url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setShareLabel("Link copied");
    } catch (e) {
      if (e.name === "AbortError") return;
      window.prompt("Copy this link:", url);
    }
    setTimeout(() => setShareLabel("Share"), 2000);
  }

  return (
    <div className="min-h-screen bg-stone-50 text-stone-900 dark:bg-stone-950 dark:text-stone-100">
      <header className="mx-auto max-w-5xl px-4 pt-8 pb-4 sm:pt-12">
        <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
          Gasoli<span className="text-amber-700 dark:text-amber-500">Know</span>
        </h1>
        <p className="mt-1 text-stone-600 dark:text-stone-400">How much will this drive cost in gas? Peso and litre estimates for Philippine roads.</p>
      </header>

      <main className="mx-auto grid max-w-5xl gap-4 px-4 pb-12 lg:grid-cols-[1fr_minmax(0,26rem)] lg:items-start">
        <div className="space-y-4 lg:col-start-1 lg:row-start-1">
          <Card title="Trip">
            <RouteFinder onDistance={(km) => set("distance", km)} />
            <Field
              className="mt-4"
              label="Distance, one way"
              name="distance"
              value={input.distance}
              onChange={set}
              suffix="km"
              error={errors.distance}
              hint={moreOpen ? "City or regular-road km. Put highway km under extra costs." : undefined}
            />
          </Card>

          <Card title="Car">
            <Field label="Fuel economy" name="economy" value={input.economy} onChange={set} suffix="km/L" error={errors.economy} hint="City driving. Check your trip computer." />
            <div className="mt-3">
              <CarProfiles
                cars={cars}
                input={input}
                onSelect={(c) => setInput((p) => ({ ...p, economy: c.economy, economyHighway: c.economyHighway }))}
                onSave={(c) => setCars((prev) => [...prev.filter((x) => x.name !== c.name), c].slice(-12))}
                onDelete={(name) => setCars((prev) => prev.filter((x) => x.name !== name))}
              />
            </div>
            <Disclosure title="Estimate from car model and years used">
              <CarLookup prices={prices} onApply={apply} />
            </Disclosure>
            <Disclosure title="Measure it with two full tanks">
              <FullTankCheck onApply={apply} />
            </Disclosure>
          </Card>

          <Card title="Fuel price">
            <Field label="Price per litre" name="price" value={input.price} onChange={set} prefix="₱" suffix="/ L" error={errors.price} />
            <div className="mt-3">
              <PriceChips data={prices} current={input.price} onPick={(p) => set("price", p)} />
            </div>
          </Card>

          <details open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)} className="group rounded-2xl border border-stone-200 bg-white shadow-sm dark:border-stone-800 dark:bg-stone-900/60">
            <summary className="flex cursor-pointer list-none items-center justify-between p-5 text-sm font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              Highway, traffic, tolls and parking
              <span className="text-lg transition-transform group-open:rotate-45 motion-reduce:transition-none" aria-hidden>
                +
              </span>
            </summary>
            <div className="grid gap-4 px-5 pb-5 sm:grid-cols-2">
              <Field label="Highway distance, one way" name="distanceHighway" value={input.distanceHighway} onChange={set} suffix="km" placeholder="0" error={errors.distanceHighway} />
              <Field label="Highway fuel economy" name="economyHighway" value={input.economyHighway} onChange={set} suffix="km/L" error={errors.economyHighway} hint="From your own highway driving if you can." />
              <Field label="Idling or stuck in traffic" name="minutesIdle" value={input.minutesIdle} onChange={set} suffix="min" placeholder="0" error={errors.minutesIdle} hint="About 0.95 L per hour, the low end of the US DOE range. Skip if your km/L is from real driving." />
              <Field label="Tolls, one way" name="tolls" value={input.tolls} onChange={set} prefix="₱" placeholder="0" error={errors.tolls} />
              <Field label="Parking per day" name="parking" value={input.parking} onChange={set} prefix="₱" placeholder="0" error={errors.parking} />
            </div>
          </details>
        </div>

        <div className="lg:sticky lg:top-4 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <Results result={result} input={input} errors={errors} onChange={set} onShare={share} shareLabel={shareLabel} />
        </div>

        <div className="lg:col-start-1 lg:row-start-2">
          <Budget input={input} roundTrip={result?.roundTrip} />
        </div>
      </main>

      {/* Mobile: keep the answer visible while editing inputs above the results. */}
      <a
        href="#results"
        className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 border-t border-amber-600/30 bg-amber-400/95 px-4 py-3 text-stone-950 backdrop-blur lg:hidden"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <span className="text-sm font-medium">Round trip</span>
        <span className="text-xl font-bold tabular-nums">{result ? formatPeso(result.roundTrip) : "Check inputs"}</span>
      </a>

      <footer className="border-t border-stone-200 dark:border-stone-800">
        <div className="mx-auto max-w-5xl space-y-6 px-4 pt-8 pb-24 lg:pb-8">
          <Sources />
          <p className="text-xs text-stone-500 dark:text-stone-400">
            Estimates only. Route data © OpenStreetMap contributors via Photon and OSRM. Your settings stay in this browser.
          </p>
        </div>
      </footer>
    </div>
  );
}
