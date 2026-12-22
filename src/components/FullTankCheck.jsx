import { useState } from "react";
import Field from "./Field.jsx";
import { measureEconomy } from "../lib/economy.js";

const btn =
  "cursor-pointer rounded-lg border border-stone-300 px-3 py-1.5 text-sm font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800";

/** Measure real km/L from two full-tank fill-ups. */
export default function FullTankCheck({ onApply }) {
  const [km, setKm] = useState("");
  const [litres, setLitres] = useState("");
  const result = measureEconomy(km, litres);
  const odd = result !== null && (result < 3 || result > 35);

  return (
    <>
      <p className="text-xs text-stone-500 dark:text-stone-400">Fill the tank full and reset your trip meter. At the next full fill, enter both numbers.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label="Distance driven" name="tankKm" value={km} onChange={(_, v) => setKm(v)} suffix="km" />
        <Field label="Litres to refill" name="tankLitres" value={litres} onChange={(_, v) => setLitres(v)} suffix="L" />
      </div>
      <div aria-live="polite">
        {result !== null && (
          <div className="rounded-xl bg-stone-100 p-3 text-sm dark:bg-stone-800/60">
            <p className="font-semibold tabular-nums">{result} km/L</p>
            {odd && <p className="mt-1 text-xs text-red-600 dark:text-red-400">That's unusual for a car. Check both numbers.</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" className={btn} onClick={() => onApply({ economy: String(result) })}>Use for city</button>
              <button type="button" className={btn} onClick={() => onApply({ economyHighway: String(result) })}>Use for highway</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
