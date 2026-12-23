import Stepper from "./Stepper.jsx";
import { formatPeso } from "../lib/format.js";

/** Cost of repeating the round trip every week. */
export default function Regular({ result, daysPerWeek, error, onChange }) {
  const people = result?.people ?? 1;
  const rows = [
    ["Per week", result?.weekly],
    ["Per month", result?.monthly],
    ["Per year", result?.yearly],
  ];
  return (
    <section className="card p-5 sm:p-6">
      <h2 className="mb-4 text-xl font-bold">Regular cost</h2>
      <Stepper label="Round trips per week" name="daysPerWeek" value={daysPerWeek} onChange={onChange} min={0} max={7} error={error} />
      <table className="mt-4 w-full tabular-nums">
        <tbody className="divide-y divide-line">
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row" className="py-2.5 text-left font-semibold">{label}</th>
              <td className="py-2.5 pl-3 text-right">
                <span className="text-2xl font-extrabold tracking-tight">{result ? formatPeso(value) : "–"}</span>
                {people > 1 && <span className="note block">{formatPeso(value / people)} each</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
