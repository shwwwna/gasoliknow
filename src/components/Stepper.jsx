import { useId } from "react";
import { toNumber } from "../lib/calc.js";

/** Small whole-number field with minus and plus buttons. Typing still works. */
export default function Stepper({ label, name, value, onChange, min, max = Infinity, error }) {
  const id = useId();
  const current = toNumber(value);
  const step = (by) => onChange(name, String(Math.min(max, Math.max(min, Math.round(current ?? min) + by))));
  const btn = "w-11 pt-[0.2em] shrink-0 text-2xl leading-none font-semibold disabled:opacity-40 enabled:hover:bg-tint";
  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <label htmlFor={id} className="font-semibold">
          {label}
        </label>
        <div className={`flex overflow-hidden rounded-lg border bg-panel text-ink ${error ? "border-danger" : "border-edge"}`}>
          <button type="button" className={`${btn} focus-visible:-outline-offset-3`} onClick={() => step(-1)} disabled={current !== null && current <= min} aria-label={`${label}: one less`}>
            −
          </button>
          <input
            id={id}
            name={name}
            type="text"
            inputMode="numeric"
            autoComplete="off"
            value={value}
            onChange={(e) => onChange(name, e.target.value)}
            onFocus={(e) => e.target.select()}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? `${id}-error` : undefined}
            className="w-12 pt-[0.2em] border-x border-line bg-transparent text-center text-lg font-bold tabular-nums focus-visible:-outline-offset-3"
          />
          <button type="button" className={`${btn} focus-visible:-outline-offset-3`} onClick={() => step(1)} disabled={current !== null && current >= max} aria-label={`${label}: one more`}>
            +
          </button>
        </div>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-right text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
