import { toNumber } from "./calc.js";

export const CONDITIONS = {
  good: { label: "Running well", factor: 1 },
  // US DOE: fixing a noticeably out-of-tune car improves mileage by 4% on average.
  // https://www.energy.gov/sites/default/files/2021-12/ES-ConsumerGuide-Fuel-Economy-Tips-508.pdf
  untuned: { label: "Noticeably out of tune", factor: 1 / 1.04 },
};
export const MAX_YEARS = 40;
/**
 * fueleconomy.gov says a properly maintained car loses little even at 10 to 15 years,
 * and gives no yearly rate, so age changes the explanation but not the figure.
 * https://fueleconomy.gov/feg/myths.shtml
 */
export const AGE_GUIDANCE_YEARS = 15;

const round1 = (v) => Math.round(v * 10) / 10;

/** Estimate km/L for a car from cars.json. Returns null if the years are invalid. */
export function estimateEconomy(car, yearsText, condition) {
  const years = toNumber(yearsText);
  if (!car || years === null || years > MAX_YEARS) return null;
  const { factor } = CONDITIONS[condition];
  return { city: round1(car.city * factor), highway: round1(car.highway * factor), pastGuidance: years > AGE_GUIDANCE_YEARS };
}

/** Full tank to full tank: km driven divided by litres needed to refill. */
export function measureEconomy(kmText, litresText) {
  const km = toNumber(kmText);
  const litres = toNumber(litresText);
  return km > 0 && litres > 0 ? round1(km / litres) : null;
}

/** How far a peso budget goes on fuel alone. */
export function budgetRange(budgetText, priceText, cityText, highwayText) {
  const budget = toNumber(budgetText);
  const price = toNumber(priceText);
  const city = toNumber(cityText);
  const highway = toNumber(highwayText);
  if (budget === null || !(price > 0) || !(city > 0)) return null;
  const litres = budget / price;
  return { litres, cityKm: litres * city, highwayKm: highway > 0 ? litres * highway : null };
}
