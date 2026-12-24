import { RATES } from "../lib/ev.js";
import { formatPeso } from "../lib/format.js";

/** Pick where you charge to use a published price there. */
export default function RateChips({ places, place, onPick }) {
  const rate = RATES[place ?? places[0]];
  return (
    <div>
      <div role="group" aria-label="Where you charge" className={`grid gap-3 ${places.length > 1 ? "sm:grid-cols-3" : ""}`}>
        {places.map((key) => (
          <button
            key={key}
            type="button"
            onClick={() => onPick(key)}
            aria-pressed={place === key}
            className={`key flex items-center justify-between gap-3 px-4 py-4 text-left ${places.length > 1 ? "sm:block" : ""}`}
          >
            <span className={`block trim-both ${places.length > 1 ? "sm:trim-top" : ""}`}>{RATES[key].label}</span>
            <span className={`block trim-both text-3xl leading-tight font-extrabold tracking-tight tabular-nums ${places.length > 1 ? "sm:trim-bottom" : ""}`}>{formatPeso(RATES[key].price)}</span>
          </button>
        ))}
      </div>
      <p className="note mt-2">
        {rate.label}: {rate.about}, from{" "}
        <a href={rate.url} target="_blank" rel="noreferrer" className="link">
          {rate.source}
        </a>
        . Yours may differ.
      </p>
    </div>
  );
}
