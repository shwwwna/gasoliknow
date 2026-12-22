import { useId, useState } from "react";
import Field from "./Field.jsx";
import cars from "../data/cars.json";
import { CONDITIONS, MAX_YEARS, estimateEconomy } from "../lib/economy.js";
import { FUELS } from "../lib/prices.js";
import { formatPeso } from "../lib/format.js";

const BRANDS = [...new Set(cars.map((c) => c.brand))];
const selectCls =
  "w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100";
const labelCls = "mb-1 block text-sm font-medium text-stone-700 dark:text-stone-300";

/** Estimate fuel economy from the car model, years in use and upkeep. */
export default function CarLookup({ prices, onApply }) {
  const id = useId();
  const [carId, setCarId] = useState("");
  const [years, setYears] = useState("");
  const [condition, setCondition] = useState("good");
  const [applied, setApplied] = useState("");

  const car = cars.find((c) => c.id === carId);
  const estimate = estimateEconomy(car, years, condition);
  // Never overwrite a typed price with the bundled rough estimate.
  const price = car && prices && !prices.estimate ? prices.prices[car.fuel] : null;
  const yearsError = years.trim() !== "" && estimateEconomy(cars[0], years, "good") === null ? `Enter 0 to ${MAX_YEARS} years.` : undefined;
  const patch = estimate && { economy: String(estimate.city), economyHighway: String(estimate.highway), ...(price ? { price: String(price) } : {}) };

  return (
    <>
      <div>
        <label htmlFor={`${id}-car`} className={labelCls}>Car model</label>
        <select id={`${id}-car`} className={selectCls} value={carId} onChange={(e) => setCarId(e.target.value)}>
          <option value="">Choose a model</option>
          {BRANDS.map((brand) => (
            <optgroup key={brand} label={brand}>
              {cars.filter((c) => c.brand === brand).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.brand} {c.model}
                </option>
              ))}
            </optgroup>
          ))}
        </select>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Years in use" name="years" value={years} onChange={(_, v) => setYears(v)} suffix="years" placeholder="e.g. 5" hint="Since it was new. 0 for brand new." error={yearsError} />
        <div>
          <label htmlFor={`${id}-condition`} className={labelCls}>Upkeep</label>
          <select id={`${id}-condition`} className={selectCls} value={condition} onChange={(e) => setCondition(e.target.value)}>
            {Object.entries(CONDITIONS).map(([key, c]) => (
              <option key={key} value={key}>{c.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div aria-live="polite">
        {estimate ? (
          <div className="rounded-xl bg-stone-100 p-3 text-sm dark:bg-stone-800/60">
            <p className="font-semibold tabular-nums">
              About {estimate.city} km/L city, {estimate.highway} km/L highway
            </p>
            <ul className="mt-1 space-y-1 text-xs text-stone-600 dark:text-stone-400">
              <li>
                {car.source} road test{car.year ? `, ${car.year}` : ""}. {car.test} Your driving will differ.
              </li>
              <li>
                {estimate.pastGuidance ? "No published figure for cars past 15 years, so nothing is taken off for age. Measure yours with two full tanks." : "Nothing taken off for age: a maintained car loses little, even at 10 to 15 years (fueleconomy.gov)."}
              </li>
              {condition === "untuned" && <li>About 4% taken off for tuning (US Department of Energy average).</li>}
            </ul>
            <a href={car.url} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center text-xs underline underline-offset-2">
              Read the road test
            </a>
            <br />
            <button
              type="button"
              onClick={() => {
                onApply(patch);
                setApplied(JSON.stringify(patch));
              }}
              className="rounded-lg bg-amber-500 px-3 py-1.5 text-sm font-medium text-stone-950 hover:bg-amber-400"
            >
              {applied === JSON.stringify(patch) ? "Applied" : "Use these figures"}
            </button>
            <p className="mt-1 text-xs text-stone-600 dark:text-stone-400">
              {price ? `Also sets the ${FUELS[car.fuel].toLowerCase()} price to ${formatPeso(price)}.` : `This model runs on ${FUELS[car.fuel].toLowerCase()}. Check that your price per litre is for that fuel.`}
            </p>
          </div>
        ) : (
          <p className="text-xs text-stone-500 dark:text-stone-400">Pick a model and enter the years to see an estimate. Only models with a published road test we could check are listed. For others, use the full-tank check below.</p>
        )}
      </div>
    </>
  );
}
