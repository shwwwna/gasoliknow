import { useId, useState } from "react";
import Field from "./Field.jsx";
import cars from "../data/cars.json";
import { CONDITIONS, MAX_YEARS, estimateEconomy } from "../lib/economy.js";
import { FUELS } from "../lib/prices.js";
import { formatPeso } from "../lib/format.js";

const BRANDS = [...new Set(cars.map((c) => c.brand))];

/** Estimate fuel economy from the car model and upkeep. Years are optional: they only change the advice. */
export default function CarLookup({ prices, onApply }) {
  const id = useId();
  const [carId, setCarId] = useState("");
  const [years, setYears] = useState("");
  const [condition, setCondition] = useState("good");
  const [applied, setApplied] = useState("");

  const car = cars.find((c) => c.id === carId);
  const yearsGiven = years.trim() !== "";
  const estimate = estimateEconomy(car, yearsGiven ? years : "0", condition);
  // Never overwrite a typed price with a rough estimate.
  const price = car && !prices.estimate ? prices.prices[car.fuel] : null;
  const yearsError = yearsGiven && estimateEconomy(cars[0], years, "good") === null ? `Enter 0 to ${MAX_YEARS} years.` : undefined;
  const patch = estimate && { economy: String(estimate.city), economyHighway: String(estimate.highway) };
  const key = JSON.stringify([carId, patch]);

  return (
    <>
      <div>
        <label htmlFor={`${id}-car`} className="label">Car model</label>
        <select id={`${id}-car`} className="control" value={carId} onChange={(e) => setCarId(e.target.value)}>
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
        {!car && <p className="note mt-1.5">Only models with a published road test are listed. If yours isn't here, measure it with two full tanks.</p>}
      </div>
      {car && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-condition`} className="label">Upkeep</label>
            <select id={`${id}-condition`} className="control" value={condition} onChange={(e) => setCondition(e.target.value)}>
              {Object.entries(CONDITIONS).map(([value, c]) => (
                <option key={value} value={value}>{c.label}</option>
              ))}
            </select>
          </div>
          <Field label="Years in use (optional)" name="years" value={years} onChange={(_, v) => setYears(v)} suffix="years" error={yearsError} />
        </div>
      )}

      <div aria-live="polite">
        {estimate && (
          <div className="rounded-lg bg-tint p-4">
            <p className="text-lg font-bold tabular-nums">
              {estimate.city} km/L city, {estimate.highway} km/L highway
            </p>
            <p className="note mt-1">
              From a {car.source} road test{car.year ? `, ${car.year}` : ""}. {car.test} Your driving will differ.{" "}
              <a href={car.url} target="_blank" rel="noreferrer" className="link">
                Read the road test
              </a>
            </p>
            {condition === "untuned" && <p className="note mt-1">About 4% taken off for tuning (US Department of Energy average).</p>}
            {yearsGiven && (
              <p className="note mt-1">
                {estimate.pastGuidance ? "No published figure for cars past 15 years, so nothing is taken off for age. Measure yours with two full tanks." : "Nothing taken off for age: a maintained car loses little, even at 10 to 15 years (fueleconomy.gov)."}
              </p>
            )}
            <button
              type="button"
              onClick={() => {
                onApply(patch, price ? car.fuel : undefined);
                setApplied(key);
              }}
              className="btn mt-3"
            >
              {applied === key ? "Figures applied" : "Use these figures"}
            </button>
            <p className="note mt-2">
              {price ? `Also sets the ${FUELS[car.fuel].toLowerCase()} price to ${formatPeso(price)}.` : `This model runs on ${FUELS[car.fuel].toLowerCase()}. Check that your price per litre is for that fuel.`}
            </p>
          </div>
        )}
      </div>
    </>
  );
}
