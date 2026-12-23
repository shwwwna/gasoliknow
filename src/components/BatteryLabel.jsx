import { useState } from "react";
import Field from "./Field.jsx";
import { toNumber } from "../lib/calc.js";
import { ETRIKE_LOSS, batteryEconomy } from "../lib/ev.js";
import { formatNumber, formatPeso } from "../lib/format.js";

/** Estimate an e-trike's km/kWh from the volts and amp-hours printed on its battery. */
export default function BatteryLabel({ price, onApply }) {
  const [volts, setVolts] = useState("");
  const [ampHours, setAmpHours] = useState("");
  const [km, setKm] = useState("");
  const result = batteryEconomy(volts, ampHours, km);
  const rate = toNumber(price);

  return (
    <>
      <p className="note">The battery or manual shows both numbers, for example 60V 20Ah. For the distance, use what you really get from full to empty, not the advertised range.</p>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Volts" name="volts" value={volts} onChange={(_, v) => setVolts(v)} suffix="V" />
        <Field label="Amp-hours" name="ampHours" value={ampHours} onChange={(_, v) => setAmpHours(v)} suffix="Ah" />
        <Field label="Km per full charge" name="fullKm" value={km} onChange={(_, v) => setKm(v)} suffix="km" />
      </div>
      <div aria-live="polite">
        {result && (
          <div className="rounded-lg bg-tint p-4">
            <p className="text-lg font-bold tabular-nums">{result.economy} km/kWh</p>
            <p className="note mt-1">
              The battery holds {formatNumber(result.kwh)} kWh.
              {rate !== null && ` Filling it from empty costs about ${formatPeso((result.kwh / (1 - ETRIKE_LOSS / 100)) * rate)}.`} This is measured at the battery, so charging loss is set to {ETRIKE_LOSS}%, the middle result in the University of the Philippines tests.
            </p>
            <button type="button" className="key mt-3 px-4" onClick={() => onApply({ economy: String(result.economy), loss: ETRIKE_LOSS })}>
              Use this figure
            </button>
          </div>
        )}
      </div>
    </>
  );
}
