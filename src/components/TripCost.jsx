import Digits from "./Digits.jsx";
import Stepper from "./Stepper.jsx";
import { useRollingNumber } from "../lib/useRollingNumber.js";
import { formatNumber, formatPeso } from "../lib/format.js";
import { FUEL } from "../lib/energy.js";

function Line({ label, value }) {
  return (
    <div className="flex justify-between gap-4">
      <dt>{label}</dt>
      <dd className="font-semibold tabular-nums">{value}</dd>
    </div>
  );
}

/** One LCD window in the faceplate, with its label printed beside it. Long numbers shrink to fit the glass. */
function Window({ label, text, size, peso }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_4.25rem] items-center gap-3">
      <div className="lcd flex items-center gap-2 px-3 py-2.5">
        {peso && <span className="text-xl leading-none font-bold">₱</span>}
        <Digits text={text} className={`min-w-0 flex-1 ${size}`} />
      </div>
      <p className="text-sm leading-tight font-semibold text-plate-label">{label}</p>
    </div>
  );
}

/** The answer, laid out like the face of a fuel pump: pesos, litres, price per litre. `trip.litres` is kWh on the electric page. */
export default function TripCost({ trip, way, onWay, price, people, peopleError, onChange, onShare, shareLabel, energy = FUEL }) {
  const total = useRollingNumber(trip?.total ?? null);
  const litres = useRollingNumber(trip?.litres ?? null);
  const show = (v) => (trip && v !== null ? formatNumber(v) : "--");
  return (
    <section id="results" aria-label="Trip cost" className="pump scroll-mt-4 rounded-2xl p-4 sm:p-5">
      <h2 className="mb-3 text-lg font-bold">Your cost</h2>
      <div role="group" aria-label="Trip type" className="grid grid-cols-2 gap-3">
        {[
          ["round", "Round trip"],
          ["one", "One way"],
        ].map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={way === key}
            onClick={() => onWay(key)}
            className="key"
          >
            {label}
          </button>
        ))}
      </div>

      <div className="plate mt-4 space-y-2.5 p-3 sm:p-3.5" aria-hidden>
        <Window label="Total" text={show(total)} size="h-13" peso />
        <Window label={energy.amount} text={show(litres)} size="h-8" />
        <Window label={`Price per ${energy.one}`} text={show(price)} size="h-8" peso />
      </div>
      <p className="sr-only" aria-live="polite">
        {trip ? `${formatPeso(trip.total)} ${way === "round" ? "round trip" : "one way"}` : "No total yet"}
      </p>
      <p className="sr-only">{trip ? `${formatNumber(trip.litres)} ${energy.many} at ${formatPeso(price)} per ${energy.one}` : ""}</p>

      {trip ? (
        <dl className="mt-4 space-y-1">
          <Line label="Distance" value={`${formatNumber(trip.km, 1)} km`} />
          {(trip.tolls > 0 || trip.parking > 0) && <Line label={energy.cost} value={formatPeso(trip.fuel)} />}
          {trip.tolls > 0 && <Line label="Tolls" value={formatPeso(trip.tolls)} />}
          {trip.parking > 0 && <Line label="Parking" value={formatPeso(trip.parking)} />}
        </dl>
      ) : (
        <p className="mt-4 font-semibold">Fix the marked fields to see your cost.</p>
      )}

      <div className="mt-4 border-t border-line pt-4">
        <Stepper label="People sharing" name="people" value={people} onChange={onChange} min={1} error={peopleError} />
        {trip?.people > 1 && (
          <>
            <div className="plate mt-4 p-3 sm:p-3.5" aria-hidden>
              <Window label="Each person pays" text={formatNumber(trip.total / trip.people)} size="h-9" peso />
            </div>
            <p className="sr-only">Each person pays {formatPeso(trip.total / trip.people)}</p>
          </>
        )}
      </div>

      <button type="button" onClick={onShare} disabled={!trip} className="key mt-5 w-full disabled:opacity-50">
        <span aria-live="polite">{shareLabel}</span>
      </button>
    </section>
  );
}
