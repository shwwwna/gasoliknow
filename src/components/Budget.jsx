import { useState } from "react";
import Field from "./Field.jsx";
import { budgetRange } from "../lib/economy.js";
import { toNumber } from "../lib/calc.js";
import { formatNumber } from "../lib/format.js";
import { FUEL } from "../lib/energy.js";

/** How far a peso amount gets you with the current car and price. */
export default function Budget({ input, roundTrip, energy = FUEL }) {
  const [budget, setBudget] = useState("");
  const range = budgetRange(budget, input.price, input.economy, input.economyHighway);
  const amount = toNumber(budget);
  const trips = range && roundTrip > 0 ? Math.floor(amount / roundTrip) : null;
  const invalid = budget.trim() !== "" && amount === null;

  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-xl font-bold">{energy.budgetTitle}</h2>
      <Field label="Amount to spend" name="budget" value={budget} onChange={(_, v) => setBudget(v)} prefix="₱" placeholder="e.g. 1000" error={invalid ? "Enter a number, 0 or more." : undefined} />
      <div aria-live="polite" className="mt-3">
        {range ? (
          <>
            <p>
              <span className="text-lg font-bold tabular-nums">{formatNumber(range.cityKm, 0)} km</span> in the city
              {range.highwayKm !== null && (
                <>
                  , or <span className="text-lg font-bold tabular-nums">{formatNumber(range.highwayKm, 0)} km</span> on the highway
                </>
              )}
              .
            </p>
            <p className="note mt-1">
              {energy.budgetAmount(formatNumber(range.litres))} Tolls and parking not counted in the distance.
              {trips !== null && ` Covers ${trips} full round ${trips === 1 ? "trip" : "trips"} of your route, tolls and parking included.`}
            </p>
          </>
        ) : invalid ? null : (
          <p className="note">
            {budget.trim() === "" ? "Enter an amount to see the distance." : energy.budgetCheck}
          </p>
        )}
      </div>
    </section>
  );
}
