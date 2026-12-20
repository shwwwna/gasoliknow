import Card from "./Card.jsx";
import Field from "./Field.jsx";
import { formatNumber, formatPeso } from "../lib/format.js";

function Row({ label, sub, value, strong }) {
  return (
    <div className="flex items-baseline justify-between gap-4 py-2">
      <div>
        <div className={strong ? "font-medium" : ""}>{label}</div>
        {sub && <div className="text-xs text-stone-500 dark:text-stone-400">{sub}</div>}
      </div>
      <div className={`tabular-nums ${strong ? "text-lg font-semibold" : ""}`}>{value}</div>
    </div>
  );
}

export default function Results({ result, input, errors, onChange, onShare, shareLabel }) {
  const ok = result !== null;
  const v = (fn) => (ok ? fn(result) : "–");
  const split = ok && result.people > 1;

  return (
    <div id="results" className="scroll-mt-4 space-y-4">
      <Card className="border-transparent! bg-gradient-to-br from-amber-400 to-orange-500 text-stone-950 dark:from-amber-500 dark:to-orange-600">
        <p className="text-sm font-medium text-stone-900/80">Round trip</p>
        <p className="mt-1 text-5xl font-bold tracking-tight tabular-nums sm:text-6xl" aria-live="polite">
          {v((r) => formatPeso(r.roundTrip))}
        </p>
        <dl className="mt-4 grid grid-cols-3 gap-2 text-sm">
          <div>
            <dt className="text-stone-900/70">One way</dt>
            <dd className="font-semibold tabular-nums">{v((r) => formatPeso(r.oneWay))}</dd>
          </div>
          <div>
            <dt className="text-stone-900/70">Fuel, one way</dt>
            <dd className="font-semibold tabular-nums">{v((r) => `${formatNumber(r.litres)} L`)}</dd>
          </div>
          <div>
            <dt className="text-stone-900/70">Total distance</dt>
            <dd className="font-semibold tabular-nums">{v((r) => `${formatNumber(r.km, 1)} km`)}</dd>
          </div>
        </dl>
        {!ok && <p className="mt-3 text-sm font-medium">Fix the highlighted fields to see your cost.</p>}
      </Card>

      <Card
        title="If you do this regularly"
        action={
          <button
            type="button"
            onClick={onShare}
            className="rounded-full border border-stone-300 px-3 py-1 text-xs font-medium hover:bg-stone-100 dark:border-stone-700 dark:hover:bg-stone-800"
          >
            {shareLabel}
          </button>
        }
      >
        <div className="grid grid-cols-2 gap-3">
          <Field label="Days per week" name="daysPerWeek" value={input.daysPerWeek} onChange={onChange} suffix="days" error={errors.daysPerWeek} />
          <Field label="People sharing" name="people" value={input.people} onChange={onChange} suffix="pax" error={errors.people} />
        </div>
        <div className="mt-3 divide-y divide-stone-200 text-sm dark:divide-stone-800">
          <Row label="Weekly" sub={ok ? `${input.daysPerWeek} round trips` : null} value={v((r) => formatPeso(r.weekly))} />
          <Row label="Monthly" sub="average month" value={v((r) => formatPeso(r.monthly))} strong />
          <Row label="Yearly" sub="52 weeks" value={v((r) => formatPeso(r.yearly))} />
        </div>
        {split && (
          <div className="mt-3 rounded-xl bg-stone-100 p-3 text-sm dark:bg-stone-800/60">
            <p className="mb-1 font-medium">Split {result.people} ways</p>
            <div className="divide-y divide-stone-200 dark:divide-stone-700">
              <Row label="One way, each" value={formatPeso(result.perPerson.oneWay)} />
              <Row label="Round trip, each" value={formatPeso(result.perPerson.roundTrip)} />
              <Row label="Monthly, each" value={formatPeso(result.perPerson.monthly)} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
