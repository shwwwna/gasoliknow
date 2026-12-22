import { useState } from "react";
import Card from "./Card.jsx";
import Field from "./Field.jsx";
import { budgetRange } from "../lib/economy.js";
import { toNumber } from "../lib/calc.js";
import { formatNumber } from "../lib/format.js";

/** How far a peso amount gets you with the current car and price. */
export default function Budget({ input, roundTrip }) {
  const [budget, setBudget] = useState("");
  const range = budgetRange(budget, input.price, input.economy, input.economyHighway);
  const amount = toNumber(budget);
  const trips = range && roundTrip > 0 ? Math.floor(amount / roundTrip) : null;
  const invalid = budget.trim() !== "" && amount === null;

  return (
    <Card title="How far will it go?">
      <Field label="Fuel budget" name="budget" value={budget} onChange={(_, v) => setBudget(v)} prefix="₱" placeholder="e.g. 1000" error={invalid ? "Enter a number, 0 or more." : undefined} />
      <div aria-live="polite" className="mt-3 text-sm">
        {range ? (
          <>
            <p>
              <span className="font-semibold tabular-nums">{formatNumber(range.cityKm, 0)} km</span> in the city
              {range.highwayKm !== null && (
                <>
                  , or <span className="font-semibold tabular-nums">{formatNumber(range.highwayKm, 0)} km</span> on the highway
                </>
              )}
              .
            </p>
            <p className="mt-1 text-xs text-stone-500 dark:text-stone-400">
              {formatNumber(range.litres)} L of fuel. Tolls and parking not counted in the distance.
              {trips !== null && ` Covers ${trips} full round ${trips === 1 ? "trip" : "trips"} of your route, tolls and parking included.`}
            </p>
          </>
        ) : invalid ? null : (
          <p className="text-xs text-stone-500 dark:text-stone-400">
            {budget.trim() === "" ? "Enter an amount to see the distance." : "Check the fuel price and city economy."}
          </p>
        )}
      </div>
    </Card>
  );
}
