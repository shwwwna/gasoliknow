import { useId } from "react";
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
function Window({ label, text, value, size, peso, live }) {
  return (
    <div className="grid grid-cols-[minmax(0,1fr)_4.25rem] items-center gap-3">
      <dt className="order-last text-sm leading-tight font-semibold text-plate-label">{label}</dt>
      <dd className="lcd flex items-center gap-2 overflow-hidden px-3 py-3">
        {peso && <span className="trim-both text-xl leading-none font-bold select-none" aria-hidden>₱</span>}
        <Digits text={text} label={value} live={live} className={`min-w-0 flex-1 ${size}`} />
      </dd>
    </div>
  );
}

/** The answer, laid out like the face of a fuel pump: pesos, litres, price per litre. `trip.litres` is kWh on the electric page. */
export default function TripCost({ trip, way, onWay, price, people, peopleError, onChange, onShare, shareLabel, energy = FUEL }) {
  const wayName = useId();
  const total = useRollingNumber(trip?.total ?? null);
  const litres = useRollingNumber(trip?.litres ?? null);
  const show = (v) => (trip && v !== null ? formatNumber(v) : "--");
  return (
    <section id="results" aria-label="Trip cost" className="pump scroll-mt-4 rounded-2xl p-4 sm:p-5">
      <h2 className="mb-3 text-lg font-bold">Your cost</h2>
      <div role="radiogroup" aria-label="Trip type" className="grid grid-cols-2 gap-3">
        {[
          ["round", "Round trip"],
          ["one", "One way"],
        ].map(([key, label]) => (
          <label key={key} className="key relative grid min-h-11 place-items-center">
            <input type="radio" name={wayName} value={key} checked={way === key} onChange={() => onWay(key)} className="absolute inset-0 size-full cursor-pointer opacity-0" />
            {label}
          </label>
        ))}
      </div>

      <dl className="plate mt-4 space-y-2.5 p-3 sm:p-3.5">
        <Window label="Total" text={show(total)} value={trip ? formatPeso(trip.total) : "No total yet"} size="h-11.5" peso live />
        <Window label={energy.amount} text={show(litres)} value={trip ? formatNumber(trip.litres) : "–"} size="h-7" />
        <Window label={`Price per ${energy.one}`} text={show(price)} value={trip ? formatPeso(price) : "–"} size="h-7" peso />
      </dl>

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
          <dl className="plate mt-4 p-3 sm:p-3.5">
            <Window label="Each person pays" text={formatNumber(trip.total / trip.people)} value={formatPeso(trip.total / trip.people)} size="h-8" peso />
          </dl>
        )}
      </div>

      <button type="button" onClick={onShare} disabled={!trip} className="key mt-5 w-full disabled:opacity-50">
        <span aria-live="polite">{shareLabel}</span>
      </button>
    </section>
  );
}
