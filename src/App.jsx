import { useEffect, useMemo, useRef, useState } from "react";
import Section, { StepTitle } from "./components/Section.jsx";
import Field from "./components/Field.jsx";
import RouteFinder from "./components/RouteFinder.jsx";
import CarProfiles from "./components/CarProfiles.jsx";
import PriceChips from "./components/PriceChips.jsx";
import TripCost from "./components/TripCost.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import Regular from "./components/Regular.jsx";
import Sources from "./components/Sources.jsx";
import Disclosure, { Toggle } from "./components/Disclosure.jsx";
import CarLookup from "./components/CarLookup.jsx";
import FullTankCheck from "./components/FullTankCheck.jsx";
import Budget from "./components/Budget.jsx";
import { formatPeso } from "./lib/format.js";
import { computeTrip, tripView, validate, toNumber } from "./lib/calc.js";
import { DEFAULT_INPUT } from "./lib/defaults.js";
import { decodeInput, encodeInput } from "./lib/share.js";
import { load, save } from "./lib/storage.js";
import { BUNDLED_PRICES, fetchPrices, initialFuel } from "./lib/prices.js";

const EXTRAS = ["distanceHighway", "minutesIdle", "tolls", "parking"];

function initialState() {
  const stored = load();
  const fromUrl = decodeInput(window.location.search);
  const hasUrl = Object.keys(fromUrl).length > 0;
  return {
    input: { ...DEFAULT_INPUT, ...(hasUrl ? fromUrl : stored.input ?? {}) },
    cars: stored.cars,
    fuel: initialFuel({ hasUrl, storedInput: stored.input, storedFuel: stored.fuel }),
    hasUrl,
  };
}

export default function App() {
  const [init] = useState(initialState);
  const [typed, setTyped] = useState(init.input);
  const [cars, setCars] = useState(init.cars);
  const [prices, setPrices] = useState(BUNDLED_PRICES);
  // The fuel whose average price we follow, or null once the user types their own.
  const [fuel, setFuel] = useState(init.fuel);
  const [way, setWay] = useState("round");
  const [shareLabel, setShareLabel] = useState("Share this trip");
  const [resultVisible, setResultVisible] = useState(false);
  const [moreOpen, setMoreOpen] = useState(() => EXTRAS.some((k) => toNumber(init.input[k]) > 0));

  const average = fuel && prices.prices[fuel];
  const input = useMemo(() => (average ? { ...typed, price: average.toFixed(2) } : typed), [typed, average]);
  const errors = useMemo(() => validate(input), [input]);
  const result = useMemo(() => computeTrip(input), [input]);
  const trip = tripView(result, input, way);

  function set(name, value) {
    if (name === "price") setFuel(null);
    setTyped((prev) => ({ ...prev, [name]: value }));
  }
  function apply(patch, nextFuel) {
    setTyped((prev) => ({ ...prev, ...patch }));
    if (nextFuel) setFuel(nextFuel);
  }

  // Traffic minutes filled in by the last lookup, so a later one without traffic data can clear them but not typed ones.
  const filledDelay = useRef(null);
  function applyRoute({ km, highwayKm, delayMinutes }) {
    const highway = Number(highwayKm.toFixed(1));
    const delay = delayMinutes === null ? null : String(Math.round(delayMinutes));
    const previous = filledDelay.current;
    filledDelay.current = delay;
    setTyped((p) => ({
      ...p,
      distance: Math.max(0, km - highway).toFixed(1),
      distanceHighway: highway > 0 ? String(highway) : "",
      minutesIdle: delay ?? (p.minutesIdle === previous ? "" : p.minutesIdle),
    }));
    if (highway > 0 || Number(delay) > 0) setMoreOpen(true);
  }

  useEffect(() => save({ input, cars, fuel }), [input, cars, fuel]);

  // A shared link is a one-off view: strip the query once loaded so reloads use saved settings.
  useEffect(() => {
    if (init.hasUrl) window.history.replaceState(null, "", window.location.pathname);
  }, [init.hasUrl]);

  useEffect(() => {
    const ctrl = new AbortController();
    fetchPrices(ctrl.signal).then(setPrices, () => {});
    return () => ctrl.abort();
  }, []);

  // The phone bar repeats the total, so hide it while the result itself is on screen.
  useEffect(() => {
    const seen = new IntersectionObserver(([entry]) => setResultVisible(entry.isIntersecting), { rootMargin: "0px 0px -160px" });
    seen.observe(document.getElementById("results"));
    return () => seen.disconnect();
  }, []);

  async function share() {
    // Always carry at least the price, so the other person's page doesn't swap in its own.
    const qs = encodeInput(input) || `p=${input.price}`;
    const url = `${window.location.origin}${window.location.pathname}?${qs}`;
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
    setTimeout(() => setShareLabel("Share this trip"), 2000);
  }

  return (
    <div className="min-h-screen">
      <header className="masthead">
        <div className="mx-auto max-w-5xl px-4 pt-5 pb-28 sm:pt-7 sm:pb-32">
          <p className="flex items-center gap-2.5 text-lg font-bold">
            <img src="/favicon.svg" alt="" width="32" height="32" />
            <span>
              Gasoli<span className="text-accent">Know</span>
            </span>
          </p>
          <h1 className="mt-7 max-w-3xl text-4xl leading-[1.05] font-extrabold tracking-tight text-balance sm:mt-10 sm:text-6xl">How much will this drive cost in gas?</h1>
          <p className="mt-4 text-lg text-muted">Follow the steps. Your cost updates as you go.</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-12 -mt-20 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="card divide-y divide-line lg:col-start-1 lg:row-start-1">
          <Section step={1} title="Enter your trip" note="Search for two places, or type the distance yourself.">
            <RouteFinder onRoute={applyRoute} />
            <Field
              className="mt-5"
              label="Distance, one way"
              name="distance"
              value={input.distance}
              onChange={set}
              suffix="km"
              error={errors.distance}
              hint={moreOpen ? "City or regular-road km only. Highway km go under step 4." : undefined}
            />
          </Section>

          <Section step={2} title="Choose your fuel" note="Tap one to use the average price, or type your station's price.">
            <PriceChips data={prices} fuel={fuel} onPick={setFuel} />
            <Field className="mt-4" label="Price per litre" name="price" value={input.price} onChange={set} prefix="₱" error={errors.price} hint={fuel ? undefined : "Using your price. Tap a fuel above to go back to the average."} />
          </Section>

          <Section step={3} title="Enter your vehicle's km per litre" note="Your trip computer shows this. Not sure? Look up your model below.">
            <Field label="Fuel economy in the city" name="economy" value={input.economy} onChange={set} suffix="km/L" error={errors.economy} />
            <div className="mt-3 mb-4">
              <CarProfiles
                cars={cars}
                input={input}
                onSelect={(c) => apply({ economy: c.economy, economyHighway: c.economyHighway })}
                onSave={(c) => setCars((prev) => [...prev.filter((x) => x.name !== c.name), c].slice(-12))}
                onDelete={(name) => setCars((prev) => prev.filter((x) => x.name !== name))}
              />
            </div>
            <Disclosure title="Look up my car or motorcycle">
              <CarLookup prices={prices} onApply={apply} />
            </Disclosure>
            <Disclosure title="Measure it with two full tanks">
              <FullTankCheck onApply={apply} />
            </Disclosure>
          </Section>

          <details open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)} className="group">
            <summary className="flex list-none items-center justify-between gap-3 rounded-b-2xl p-5 hover:text-accent sm:p-6">
              <StepTitle step={4} title="Add extras (optional)" note="Highway driving, traffic, tolls and parking" />
              <Toggle />
            </summary>
            <div className="grid gap-5 px-5 pb-6 sm:grid-cols-2 sm:px-6">
              <Field label="Highway distance, one way" name="distanceHighway" value={input.distanceHighway} onChange={set} suffix="km" placeholder="0" error={errors.distanceHighway} />
              <Field label="Fuel economy on the highway" name="economyHighway" value={input.economyHighway} onChange={set} suffix="km/L" error={errors.economyHighway} />
              <Field label="Tolls, one way" name="tolls" value={input.tolls} onChange={set} prefix="₱" placeholder="0" error={errors.tolls} />
              <Field label="Parking per day" name="parking" value={input.parking} onChange={set} prefix="₱" placeholder="0" error={errors.parking} />
              <Field className="sm:col-span-2" label="Stuck in traffic, one way" name="minutesIdle" value={input.minutesIdle} onChange={set} suffix="min" placeholder="0" error={errors.minutesIdle} hint="Counts 0.95 L per hour of idling, the low end of the US DOE range. Skip it if your km/L comes from real driving." />
            </div>
          </details>
        </div>

        <div className="lg:top-5 lg:[@media(min-height:42rem)]:sticky lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <TripCost trip={trip} way={way} onWay={setWay} price={toNumber(input.price)} people={input.people} peopleError={errors.people} onChange={set} onShare={share} shareLabel={shareLabel} />
        </div>

        <div className="space-y-6 lg:col-start-1 lg:row-start-2">
          <Regular result={result} daysPerWeek={input.daysPerWeek} error={errors.daysPerWeek} onChange={set} />
          <Budget input={input} roundTrip={result?.roundTrip} />
        </div>
      </main>

      {/* Phones: keep the answer in view while editing the form above it. */}
      {!resultVisible && (
        <a
          href="#results"
          className="fixed inset-x-0 bottom-0 z-10 flex items-center justify-between gap-4 pump px-4 pt-3 focus-visible:-outline-offset-4 lg:hidden"
          style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
        >
          <span>
            <span className="block text-sm font-semibold">{way === "round" ? "Round trip" : "One way"}</span>
            <span className="block text-2xl leading-tight font-bold tabular-nums">{trip ? formatPeso(trip.total) : "Check inputs"}</span>
          </span>
          <span className="font-semibold underline underline-offset-3">See details</span>
        </a>
      )}

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl px-4 pt-8 pb-28 lg:pb-10">
          <Sources />
          <div className="mt-6 -ml-3">
            <ThemeToggle />
          </div>
          <p className="note mt-3">Estimates only. Route data © OpenStreetMap contributors via Photon and OSRM. Live traffic, when available, © TomTom. Your settings stay in this browser.</p>
        </div>
      </footer>
    </div>
  );
}
