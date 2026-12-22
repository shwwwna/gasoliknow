import { FUELS } from "../lib/prices.js";
import { formatPeso } from "../lib/format.js";

export default function PriceChips({ data, current, onPick }) {
  if (!data) return <p className="text-xs text-stone-500 dark:text-stone-400">Loading current prices…</p>;
  const entries = Object.entries(data.prices).filter(([k, v]) => FUELS[k] && Number.isFinite(v));
  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-2">
        {entries.map(([fuel, price]) => (
          <button
            key={fuel}
            type="button"
            onClick={() => onPick(String(price))}
            aria-pressed={Number(current) === price}
            className={`rounded-full border px-3 py-1 text-sm ${
              Number(current) === price
                ? "border-amber-500 bg-amber-50 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200"
                : "border-stone-300 hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
            }`}
          >
            {FUELS[fuel]} {formatPeso(price)}
          </button>
        ))}
      </div>
      <p className="text-xs text-stone-500 dark:text-stone-400">
        {data.estimate ? (
          "Rough estimate only. Check today's pump price below."
        ) : (
          <>
            National average{data.asOf ? ` as of ${new Date(data.asOf + "T00:00:00").toLocaleDateString("en-PH", { month: "short", day: "numeric", year: "numeric" })}` : ""} from{" "}
            <a href={data.sourceUrl} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center underline underline-offset-2">
              {data.source.replace(/ \(.*\)$/, "")}
            </a>
            . Prices vary by station and region.
          </>
        )}
      </p>
    </div>
  );
}
