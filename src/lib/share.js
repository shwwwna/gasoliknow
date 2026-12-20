import { DEFAULT_INPUT, INPUT_KEYS } from "./defaults.js";
import { toNumber } from "./calc.js";

/** Short URL param names to keep shared links compact. */
const SHORT = { distance: "d", economy: "e", distanceHighway: "hd", economyHighway: "he", minutesIdle: "i", price: "p", tolls: "t", parking: "pk", daysPerWeek: "w", people: "n" };

/** Encode inputs that differ from defaults into a query string (no leading "?"). */
export function encodeInput(input) {
  const params = new URLSearchParams();
  for (const k of INPUT_KEYS) {
    const v = String(input[k] ?? "").trim();
    if (v !== DEFAULT_INPUT[k] && (v === "" || toNumber(v) !== null)) params.set(SHORT[k], v);
  }
  return params.toString();
}

/** Decode a query string into a partial input object. Ignores unknown or invalid values. */
export function decodeInput(search) {
  const params = new URLSearchParams(search);
  const out = {};
  for (const k of INPUT_KEYS) {
    if (!params.has(SHORT[k])) continue;
    const v = params.get(SHORT[k]).trim();
    if (v === "" || toNumber(v) !== null) out[k] = v.slice(0, 12);
  }
  return out;
}
