import { useState } from "react";
import Field from "./Field.jsx";
import { measureEconomy } from "../lib/economy.js";

/** Measure real km/L from two full-tank fill-ups. */
export default function FullTankCheck({ onApply }) {
  const [km, setKm] = useState("");
  const [litres, setLitres] = useState("");
  const result = measureEconomy(km, litres);
  const odd = result !== null && (result < 3 || result > 35);

  return (
    <>
      <p className="note">Fill the tank full and reset your trip meter. At the next full fill, enter both numbers.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Distance driven" name="tankKm" value={km} onChange={(_, v) => setKm(v)} suffix="km" />
        <Field label="Litres to refill" name="tankLitres" value={litres} onChange={(_, v) => setLitres(v)} suffix="L" />
      </div>
      <div aria-live="polite">
        {result !== null && (
          <div className="rounded-lg bg-tint p-4">
            <p className="text-lg font-bold tabular-nums">{result} km/L</p>
            {odd && <p className="mt-1 text-sm font-semibold text-danger">{result > 35 ? "High for a car, though normal for many motorcycles. Check both numbers." : "That's unusually low. Check both numbers."}</p>}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" className="key px-4" onClick={() => onApply({ economy: String(result) })}>Use for city</button>
              <button type="button" className="key px-4" onClick={() => onApply({ economyHighway: String(result) })}>Use for highway</button>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
