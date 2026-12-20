import fallback from "../data/prices.json";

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
