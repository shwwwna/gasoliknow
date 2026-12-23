import { useState } from "react";
import Field from "./Field.jsx";
import { measureEconomy } from "../lib/economy.js";

/** Measure real km/kWh between two full charges. Metered at the charger, so it already counts charging loss. */
export default function ChargeCheck({ onApply }) {
  const [km, setKm] = useState("");
  const [kwh, setKwh] = useState("");
  const result = measureEconomy(km, kwh);
  const odd = result !== null && (result < 2 || result > 25);

  return (
    <>
      <p className="note">Charge to full and reset your trip meter. After the next full charge, enter the km you drove and the kWh it took, from the charger's app or a plug-in power meter.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Distance driven" name="chargeKm" value={km} onChange={(_, v) => setKm(v)} suffix="km" />
        <Field label="Electricity to recharge" name="chargeKwh" value={kwh} onChange={(_, v) => setKwh(v)} suffix="kWh" />
      </div>
      <div aria-live="polite">
        {result !== null && (
          <div className="rounded-lg bg-tint p-4">
            <p className="text-lg font-bold tabular-nums">{result} km/kWh</p>
            {odd && <p className="mt-1 text-sm font-semibold text-danger">That's unusually {result > 25 ? "high" : "low"}. Check both numbers.</p>}
            <p className="note mt-1">Charging loss is already counted, so it is set to 0.</p>
            <button type="button" className="key mt-3 px-4" onClick={() => onApply({ economy: String(result), economyHighway: String(result), loss: "0" })}>
              Use this figure
            </button>
          </div>
        )}
      </div>
    </>
  );
}
