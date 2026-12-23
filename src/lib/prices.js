import fallback from "../data/prices.json";
import { DEFAULT_INPUT } from "./defaults.js";

export const FUELS = { gasoline: "Gasoline", diesel: "Diesel" };

/** Fetch current prices from the Worker; fall back to the bundled file. */
export async function fetchPrices(signal) {
  try {
    const res = await fetch("/api/prices", { signal });
    if (!res.ok) throw new Error(String(res.status));
    const data = await res.json();
    if (data && data.prices) return data;
  } catch (e) {
    if (e.name === "AbortError") throw e;
  }
  return fallback;
}

export const BUNDLED_PRICES = fallback;

/**
 * Which fuel's average the price field should follow, or null to leave the price alone.
 * Shared links and typed prices are kept. Before fuels were saved, an untouched price stayed at the default.
 */
export function initialFuel({ hasUrl, storedInput, storedFuel }) {
  if (hasUrl) return null;
  if (storedFuel !== undefined) return FUELS[storedFuel] ? storedFuel : null;
  return !storedInput || storedInput.price === DEFAULT_INPUT.price ? "gasoline" : null;
}
