import { useEffect, useMemo, useState } from "react";
import Masthead from "./components/Masthead.jsx";
import CostBar from "./components/CostBar.jsx";
import Section, { StepTitle } from "./components/Section.jsx";
import Field from "./components/Field.jsx";
import RouteFinder from "./components/RouteFinder.jsx";
import CarProfiles from "./components/CarProfiles.jsx";
import RateChips from "./components/RateChips.jsx";
import TripCost from "./components/TripCost.jsx";
import ThemeToggle from "./components/ThemeToggle.jsx";
import Regular from "./components/Regular.jsx";
import EvSources from "./components/EvSources.jsx";
import Disclosure, { Toggle } from "./components/Disclosure.jsx";
import EvLookup from "./components/EvLookup.jsx";
import ChargeCheck from "./components/ChargeCheck.jsx";
import BatteryLabel from "./components/BatteryLabel.jsx";
import Budget from "./components/Budget.jsx";
import { toNumber, tripView } from "./lib/calc.js";
import { DEFAULT_SPECS, DEFAULT_TRIP, ETRIKE_LOSS, RATES, VEHICLES, atSocket, computeEvTrip, decodeEv, encodeEv, inputFor, validateEv, withoutHighway } from "./lib/ev.js";
import { POWER } from "./lib/energy.js";
import { read, save } from "./lib/storage.js";
import { useShare } from "./lib/useShare.js";

const KEY = "gasoliknow:ev:v1";
const EXTRAS = ["distanceHighway", "tolls", "parking"];
const LTO_NEWS = "https://www.philstar.com/nation/2026/05/02/2525008/lto-clarifies-e-bike-e-trike-ban";

function initialState() {
  const stored = read(KEY);
  const link = decodeEv(window.location.search);
  // Your own figures stay out of a shared trip, but your saved vehicles are still listed.
  const from = link ? { vehicle: link.vehicle, trip: link.trip, specs: { [link.vehicle]: link.spec }, place: null } : stored;
  return {
    vehicle: Object.hasOwn(VEHICLES, from.vehicle ?? "") ? from.vehicle : "car",
    trip: { ...DEFAULT_TRIP, ...from.trip },
    specs: {
      car: { ...DEFAULT_SPECS.car, ...from.specs?.car },
      etrike: { ...DEFAULT_SPECS.etrike, ...from.specs?.etrike },
    },
    place: from.place === undefined ? "home" : from.place,
    saved: Array.isArray(stored.saved) ? stored.saved : [],
    fromLink: link !== null,
  };
}

export default function EvApp() {
  const [init] = useState(initialState);
  const [vehicle, setVehicle] = useState(init.vehicle);
  const [typed, setTyped] = useState(init.trip);
  // Km/kWh and charging loss are kept per vehicle type, so switching back and forth loses nothing.
  const [specs, setSpecs] = useState(init.specs);
  const [saved, setSaved] = useState(init.saved);
  // Where you charge, or null once the user types their own price.
  const [chosenPlace, setChosenPlace] = useState(init.place);
  const [way, setWay] = useState("round");
  const [shareLabel, share] = useShare();
  const [moreOpen, setMoreOpen] = useState(() => EXTRAS.some((k) => toNumber(init.trip[k]) > 0));

  const car = vehicle === "car";
  const { noun, example, start, places } = VEHICLES[vehicle];
  // Public car chargers aren't offered for e-trikes, so those fall back to home.
  const place = chosenPlace && !places.includes(chosenPlace) ? "home" : chosenPlace;
  const price = place && RATES[place] ? RATES[place].price.toFixed(2) : typed.price;

  const input = useMemo(() => inputFor(vehicle, { ...typed, price }, specs[vehicle]), [vehicle, typed, price, specs]);
  const errors = useMemo(() => validateEv(input), [input]);
  const result = useMemo(() => computeEvTrip(input), [input]);
  const trip = tripView(result, input, way);
  const atStart = Object.entries(DEFAULT_SPECS[vehicle]).every(([k, v]) => specs[vehicle][k] === v);

  function set(name, value) {
    if (name === "price") setChosenPlace(null);
    setTyped((prev) => ({ ...prev, [name]: value }));
  }
  const setSpec = (patch) => setSpecs((prev) => ({ ...prev, [vehicle]: { ...prev[vehicle], ...patch } }));
  const setSpecField = (name, value) => setSpec({ [name]: value });

  function choose(next) {
    setVehicle(next);
    if (next === "etrike") setTyped(withoutHighway);
  }

  function applyRoute({ km, highwayKm }) {
    const highway = car ? Number(highwayKm.toFixed(1)) : 0;
    setTyped((p) => ({ ...p, distance: Math.max(0, km - highway).toFixed(1), distanceHighway: highway > 0 ? String(highway) : "" }));
    if (highway > 0) setMoreOpen(true);
  }

  useEffect(() => save({ vehicle, trip: { ...typed, price }, specs, place: chosenPlace, saved }, KEY), [vehicle, typed, price, specs, chosenPlace, saved]);

  // A shared link is a one-off view: strip the query once loaded so reloads use saved settings.
  useEffect(() => {
    if (init.fromLink) window.history.replaceState(null, "", window.location.pathname);
  }, [init.fromLink]);

  return (
    <div className="min-h-screen">
      <Masthead page="ev" title="How much will this drive cost to charge?" note="For electric cars and e-trikes. Your cost updates as you go." />

      <main className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)] gap-6 px-4 pb-12 -mt-20 lg:grid-cols-[minmax(0,1fr)_24rem] lg:items-start">
        <div className="card divide-y divide-line lg:col-start-1 lg:row-start-1">
          <Section step={1} title="Choose your vehicle">
            <div role="group" aria-label="Vehicle" className="grid grid-cols-2 gap-3">
              {Object.entries(VEHICLES).map(([key, v]) => (
                <button key={key} type="button" onClick={() => choose(key)} aria-pressed={vehicle === key} className="key px-4 py-3 text-lg">
                  {v.label}
                </button>
              ))}
            </div>
          </Section>

          <Section step={2} title="Enter your trip" note="Search for two places, or type the distance yourself.">
            {!car && (
              <p className="note mb-4">
                The search gives a car's route. The LTO bars e-trikes from national roads such as EDSA, C5 and Roxas Boulevard (
                <a className="link" href={LTO_NEWS} target="_blank" rel="noreferrer">
                  Philstar, May 2026
                </a>
                ), so your own route may be longer.
              </p>
            )}
            <RouteFinder key={vehicle} onRoute={applyRoute} tolls={car ? undefined : ""} noTraffic=" without traffic." />
            <Field
              className="mt-5"
              label="Distance, one way"
              name="distance"
              value={input.distance}
              onChange={set}
              suffix="km"
              error={errors.distance}
              hint={car && moreOpen ? "City or regular-road km only. Highway km go under step 5." : undefined}
            />
          </Section>

          <Section step={3} title="Set your charging price" note={car ? "Tap where you charge, or type the price per kWh." : "Tap to use Meralco's rate, or type the rate on your electric bill."}>
            <RateChips places={places} place={place} onPick={setChosenPlace} />
            <Field className="mt-4" label="Price per kWh" name="price" value={input.price} onChange={set} prefix="₱" error={errors.price} hint={place ? undefined : "Using your price. Tap a rate above to go back to it."} />
          </Section>

          <Section step={4} title={`Enter your ${noun}'s km per kWh`} note={car ? "Your trip computer shows this. Not sure? Look up your model below." : "Not sure? Look up your model or work it out below."}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field
                label={car ? "Km per kWh in the city" : "Km per kWh"}
                name="economy"
                value={input.economy}
                onChange={setSpecField}
                suffix="km/kWh"
                error={errors.economy}
                hint={atStart ? `Starting figure: ${start.brand} ${start.model}, as tested. Change it to yours.` : undefined}
              />
              <Field
                label="Charging loss"
                name="loss"
                value={input.loss}
                onChange={setSpecField}
                suffix="%"
                error={errors.loss}
                hint={car ? "Electricity lost before it reaches the battery, usually about 10%." : `Use 0 if you measured the electricity at the socket, or about ${ETRIKE_LOSS} if at the battery.`}
              />
            </div>
            <div className="mt-3 mb-4">
              <CarProfiles
                key={vehicle}
                cars={saved.filter((s) => s.vehicle === vehicle)}
                input={input}
                keys={car ? ["economy", "economyHighway", "loss"] : ["economy", "loss"]}
                noun={noun}
                example={example}
                energy={POWER}
                onSelect={({ economy, economyHighway = "", loss }) => setSpec({ economy, economyHighway, loss })}
                onSave={(s) => setSaved((prev) => [...prev.filter((x) => x.vehicle !== vehicle || x.name !== s.name), { ...s, vehicle }].slice(-24))}
                onDelete={(name) => setSaved((prev) => prev.filter((x) => x.vehicle !== vehicle || x.name !== name))}
              />
            </div>
            <Disclosure title={`Look up my ${noun}`}>
              <EvLookup key={vehicle} vehicle={vehicle} onApply={setSpec} />
            </Disclosure>
            {!car && (
              <Disclosure title="Work it out from the battery label">
                <BatteryLabel price={input.price} onApply={setSpec} />
              </Disclosure>
            )}
            <Disclosure title="Measure it between two full charges">
              <ChargeCheck key={vehicle} onApply={({ economyHighway, ...rest }) => setSpec(car ? { economyHighway, ...rest } : rest)} />
            </Disclosure>
          </Section>

          <details open={moreOpen} onToggle={(e) => setMoreOpen(e.currentTarget.open)} className="group">
            <summary className="flex list-none items-center justify-between gap-3 rounded-b-2xl p-5 hover:text-accent sm:p-6">
              <StepTitle step={5} title={car ? "Add extras (optional)" : "Add parking (optional)"} note={car ? "Highway driving, tolls and parking" : undefined} />
              <Toggle />
            </summary>
            <div className="grid gap-5 px-5 pb-6 sm:grid-cols-2 sm:px-6">
              {car && (
                <>
                  <Field label="Highway distance, one way" name="distanceHighway" value={input.distanceHighway} onChange={set} suffix="km" placeholder="0" error={errors.distanceHighway} />
                  <Field label="Km per kWh on the highway" name="economyHighway" value={input.economyHighway} onChange={setSpecField} suffix="km/kWh" error={errors.economyHighway} />
                  <Field label="Tolls, one way" name="tolls" value={input.tolls} onChange={set} prefix="₱" placeholder="0" error={errors.tolls} />
                </>
              )}
              <Field label="Parking per day" name="parking" value={input.parking} onChange={set} prefix="₱" placeholder="0" error={errors.parking} />
            </div>
          </details>
        </div>

        <div className="lg:top-5 lg:[@media(min-height:42rem)]:sticky lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <TripCost
            trip={trip}
            way={way}
            onWay={setWay}
            price={toNumber(input.price)}
            people={input.people}
            peopleError={errors.people}
            onChange={set}
            onShare={() => share(encodeEv(vehicle, input))}
            shareLabel={shareLabel}
            energy={POWER}
          />
        </div>

        <div className="space-y-6 lg:col-start-1 lg:row-start-2">
          <Regular result={result} daysPerWeek={input.daysPerWeek} error={errors.daysPerWeek} onChange={set} />
          <Budget input={atSocket(input)} roundTrip={result?.roundTrip} energy={POWER} />
        </div>
      </main>

      <CostBar trip={trip} way={way} />

      <footer className="border-t border-line">
        <div className="mx-auto max-w-5xl px-4 pt-8 pb-28 lg:pb-10">
          <EvSources />
          <div className="mt-6 -ml-3">
            <ThemeToggle />
          </div>
          <p className="note mt-3">Estimates only. Route data © OpenStreetMap contributors via Photon and OSRM. Traffic time, when available, © TomTom. Your settings stay in this browser.</p>
        </div>
      </footer>
    </div>
  );
}
