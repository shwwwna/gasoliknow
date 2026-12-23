import { DEFAULT_INPUT } from "./defaults.js";
import { toNumber } from "./calc.js";

/** Short URL param names to keep shared links compact. */
const SHORT = { distance: "d", economy: "e", distanceHighway: "hd", economyHighway: "he", minutesIdle: "i", price: "p", tolls: "t", parking: "pk", daysPerWeek: "w", people: "n" };

/** Encode inputs that differ from defaults into a query string (no leading "?"). */
export function encodeInput(input, defaults = DEFAULT_INPUT, short = SHORT) {
  const params = new URLSearchParams();
  for (const k of Object.keys(defaults)) {
    const v = String(input[k] ?? "").trim();
    if (v !== defaults[k] && (v === "" || toNumber(v) !== null)) params.set(short[k], v);
  }
  return params.toString();
}

/** Decode a query string into a partial input object. Ignores unknown or invalid values. */
export function decodeInput(search, short = SHORT) {
  const params = new URLSearchParams(search);
  const out = {};
  for (const [k, name] of Object.entries(short)) {
    if (!params.has(name)) continue;
    const v = params.get(name).trim();
    if (v === "" || toNumber(v) !== null) out[k] = v.slice(0, 12);
  }
  return out;
}
