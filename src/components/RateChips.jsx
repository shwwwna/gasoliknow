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
            className={`key flex items-center justify-between gap-3 px-4 py-2.5 text-left ${places.length > 1 ? "sm:block sm:py-3" : ""}`}
          >
            <span className="block">{RATES[key].label}</span>
            <span className="block text-3xl leading-tight font-extrabold tracking-tight tabular-nums">{formatPeso(RATES[key].price)}</span>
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
