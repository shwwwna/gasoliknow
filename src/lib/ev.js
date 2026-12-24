import rates from "../data/rates.json";
import evs from "../data/evs.json";
import { computeTrip, toNumber, validate } from "./calc.js";
import { decodeInput, encodeInput } from "./share.js";

export const RATES = rates;

/**
 * Share of the electricity from the socket that never reaches the battery.
 * Car reviews give km/kWh at the battery, so the loss is added on top. The e-trike studies metered the socket, so theirs is 0.
 *  - Car: fueleconomy.gov, combined driving. https://www.fueleconomy.gov/feg/atv-ev.shtml
 *  - E-trike: median of the 24 tests (Tables 3 to 6) in Mariano et al., 2019, which measured both ends. They ranged from 7 to 67%.
 */
export const CAR_LOSS = "10";
export const ETRIKE_LOSS = "34";

const TRIP = { distance: "15", distanceHighway: "", price: rates.home.price.toFixed(2), tolls: "", parking: "", daysPerWeek: "5", people: "1" };

/** The starting model is one of the tested ones, so the first answer on screen has a source. */
export const VEHICLES = {
  car: { label: "Electric car", noun: "electric car", example: "Dolphin", start: evs.find((v) => v.id === "byd-atto-3"), places: ["home", "ac", "dc"] },
  etrike: { label: "E-trike", noun: "e-trike", example: "Hero", start: evs.find((v) => v.id === "nwow-hero"), places: ["home"] },
};

/** The fields a tested model fills in. */
export const specOf = (v) =>
  v.type === "car"
    ? { economy: String(v.city), economyHighway: String(v.highway), loss: CAR_LOSS }
    : { economy: String(v.city), economyHighway: "", loss: "0" };

export const DEFAULT_TRIP = TRIP;
export const DEFAULT_SPECS = { car: specOf(VEHICLES.car.start), etrike: specOf(VEHICLES.etrike.start) };

/** The whole input for a vehicle. E-trikes are kept off major roads, so highway km and tolls don't count for them. */
export function inputFor(vehicle, trip, spec) {
  const input = { ...trip, ...spec };
  return vehicle === "etrike" ? { ...input, distanceHighway: "", economyHighway: "", tolls: "" } : input;
}

/** All the km on one figure, for a vehicle with no separate highway part. `split` remembers the two parts for withHighway. */
export function withoutHighway(trip) {
  const highway = toNumber(trip.distanceHighway);
  if (!highway) return trip;
  const total = String(Math.round(((toNumber(trip.distance) ?? 0) + highway) * 10) / 10);
  return { ...trip, distance: total, distanceHighway: "", split: { total, distance: trip.distance, distanceHighway: trip.distanceHighway } };
}

/** Undoes withoutHighway, unless the distance has changed since: the old parts wouldn't add up to it. */
export function withHighway({ split, ...trip }) {
  return split && split.total === trip.distance ? { ...trip, distance: split.distance, distanceHighway: split.distanceHighway } : trip;
}

export function validateEv(input) {
  const errors = validate({ ...input, minutesIdle: "" });
  if (errors.price) errors.price = "Enter a valid price per kWh.";
  if (errors.economy) errors.economy = "Km per kWh must be more than 0.";
  if (errors.economyHighway) errors.economyHighway = "Highway km per kWh must be more than 0.";
  const loss = toNumber(input.loss);
  if (loss === null || loss > 90) errors.loss = "Use 0 to 90%.";
  return errors;
}

/** The same input with km/kWh counted at the socket, which is the electricity you pay for. */
export function atSocket(input) {
  const kept = 1 - (toNumber(input.loss) ?? NaN) / 100;
  const scale = (text) => {
    const n = toNumber(text);
    return n === null ? "" : String(n * kept);
  };
  return { ...input, minutesIdle: "", economy: scale(input.economy), economyHighway: scale(input.economyHighway) };
}

/** Same result as computeTrip, where `litres` is kWh from the socket and `fuel` is the cost of charging. */
export function computeEvTrip(input) {
  return Object.keys(validateEv(input)).length ? null : computeTrip(atSocket(input));
}

/** Energy in a battery from its label, and the km it gives per kWh. Null until all three are filled in. */
export function batteryEconomy(voltsText, ampHoursText, kmText) {
  const kwh = (toNumber(voltsText) * toNumber(ampHoursText)) / 1000;
  const km = toNumber(kmText);
  return kwh > 0 && km > 0 ? { kwh, economy: Math.round((km / kwh) * 10) / 10 } : null;
}

const SHORT = { distance: "d", economy: "e", distanceHighway: "hd", economyHighway: "he", loss: "l", price: "p", tolls: "t", parking: "pk", daysPerWeek: "w", people: "n" };
const VEHICLE_PARAM = "v";

/** Always carries the vehicle and price, so the other person's page doesn't swap in its own. */
export function encodeEv(vehicle, input) {
  const params = new URLSearchParams(encodeInput(input, inputFor(vehicle, TRIP, DEFAULT_SPECS[vehicle]), SHORT));
  params.set(SHORT.price, input.price);
  params.set(VEHICLE_PARAM, vehicle);
  return params.toString();
}

/** Returns { vehicle, trip, spec } with only the values in the link, or null when it carries none. */
export function decodeEv(search) {
  const input = decodeInput(search, SHORT);
  const named = new URLSearchParams(search).get(VEHICLE_PARAM);
  if (!Object.hasOwn(VEHICLES, named ?? "") && !Object.keys(input).length) return null;
  const pick = (keys) => Object.fromEntries(Object.entries(input).filter(([k]) => keys.includes(k)));
  return { vehicle: named === "etrike" ? "etrike" : "car", trip: pick(Object.keys(TRIP)), spec: pick(Object.keys(DEFAULT_SPECS.car)) };
}
