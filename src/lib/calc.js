/**
 * Fuel an idling car burns, in litres per hour. US DOE gives a quarter to half a gallon,
 * depending on engine size and air-conditioning; this is the low end.
 * https://www.energy.gov/sites/default/files/2021-12/ES-ConsumerGuide-Fuel-Economy-Tips-508.pdf
 */
export const IDLE_LITRES_PER_HOUR = 0.95;
export const WEEKS_PER_MONTH = 52 / 12;
export const WEEKS_PER_YEAR = 52;

/** Parse user text into a finite non-negative number, or null if blank/invalid. */
export function toNumber(value) {
  if (value === null || value === undefined) return null;
  const text = String(value).replace(/,/g, "").trim();
  if (text === "") return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

/** Validate inputs. Returns an object mapping field name to an error message. */
export function validate(input) {
  const errors = {};
  const num = (k) => toNumber(input[k]);
  const required = (k, label) => {
    if (num(k) === null) errors[k] = `Enter a valid ${label}.`;
  };
  required("distance", "distance");
  required("price", "fuel price");
  if (!(num("economy") > 0)) errors.economy = "Fuel economy must be more than 0.";
  if ((num("distanceHighway") ?? 0) > 0 && !(num("economyHighway") > 0))
    errors.economyHighway = "Highway fuel economy must be more than 0.";
  for (const k of ["distanceHighway", "minutesIdle", "tolls", "parking"]) {
    if (input[k] !== "" && input[k] != null && num(k) === null) errors[k] = "Enter a number, 0 or more.";
  }
  const days = num("daysPerWeek");
  if (days === null || days > 7) errors.daysPerWeek = "Use 0 to 7 days.";
  const people = num("people");
  if (people === null || people < 1 || !Number.isInteger(people)) errors.people = "Use a whole number, 1 or more.";
  return errors;
}

/**
 * Compute trip costs. Distances are one way. Tolls are one way; parking is per day.
 * Returns null when inputs are invalid.
 */
export function computeTrip(input) {
  if (Object.keys(validate(input)).length) return null;
  const n = (k) => toNumber(input[k]) ?? 0;
  const highwayKm = n("distanceHighway");
  const litres =
    n("distance") / n("economy") +
    (highwayKm > 0 ? highwayKm / n("economyHighway") : 0) +
    (n("minutesIdle") / 60) * IDLE_LITRES_PER_HOUR;
  const fuel = litres * n("price");
  const oneWay = fuel + n("tolls");
  const roundTrip = oneWay * 2 + n("parking");
  const days = n("daysPerWeek");
  const people = Math.max(1, Math.floor(n("people")));
  const weekly = roundTrip * days;
  return {
    litres,
    fuel,
    oneWay,
    roundTrip,
    weekly,
    monthly: weekly * WEEKS_PER_MONTH,
    yearly: weekly * WEEKS_PER_YEAR,
    perPerson: { oneWay: oneWay / people, roundTrip: roundTrip / people, monthly: (weekly * WEEKS_PER_MONTH) / people },
    people,
    km: (n("distance") + highwayKm) * 2,
  };
}

/** The figures for one way or the round trip, itemised. Parking counts only in the round trip. */
export function tripView(result, input, way) {
  if (!result) return null;
  const legs = way === "round" ? 2 : 1;
  return {
    total: way === "round" ? result.roundTrip : result.oneWay,
    litres: result.litres * legs,
    fuel: result.fuel * legs,
    tolls: (toNumber(input.tolls) ?? 0) * legs,
    parking: way === "round" ? toNumber(input.parking) ?? 0 : 0,
    km: (result.km / 2) * legs,
    people: result.people,
  };
}
