import { FUELS } from "../lib/prices.js";
import { formatPeso } from "../lib/format.js";

/** Pick a fuel to follow its current average price. */
export default function PriceChips({ data, fuel, onPick }) {
  const entries = Object.entries(data.prices).filter(([k, v]) => FUELS[k] && Number.isFinite(v));
  return (
    <div>
      <div role="group" aria-label="Fuel" className="grid grid-cols-2 gap-3">
        {entries.map(([key, price]) => (
          <button
            key={key}
            type="button"
            onClick={() => onPick(key)}
            aria-pressed={fuel === key}
            className="key px-4 py-4 text-left"
          >
            <span className="trim-top block">{FUELS[key]}</span>
            <span className="trim-bottom block text-3xl leading-tight font-extrabold tracking-tight tabular-nums">{formatPeso(price)}</span>
          </button>
        ))}
      </div>
      <p className="note mt-2">
        {data.estimate ? (
          "Rough estimate only. Check today's pump price at the bottom of the page."
        ) : (
          <>
            National average{data.asOf ? ` as of ${new Date(data.asOf + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}` : ""}, from{" "}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="link">
              {data.source.replace(/ \(.*\)$/, "")}
            </a>
            . Your station may differ.
          </>
        )}
      </p>
    </div>
  );
}
