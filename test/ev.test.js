import { describe, expect, it } from "vitest";
import evs from "../src/data/evs.json";
import { DEFAULT_SPECS, DEFAULT_TRIP, RATES, VEHICLES, atSocket, batteryEconomy, computeEvTrip, decodeEv, encodeEv, inputFor, specOf, validateEv, withHighway, withoutHighway } from "../src/lib/ev.js";
import { budgetRange } from "../src/lib/economy.js";

const trip = { ...DEFAULT_TRIP, distance: "90", price: "15" };
const spec = { economy: "10", economyHighway: "5", loss: "10" };
const car = inputFor("car", trip, spec);

describe("computeEvTrip", () => {
  it("adds charging loss on top of the battery's energy", () => {
    const r = computeEvTrip(car);
    expect(r.litres).toBeCloseTo(10); // 9 kWh in the battery, 10 from the socket
    expect(r.oneWay).toBeCloseTo(150);
    expect(computeEvTrip({ ...car, loss: "0" }).litres).toBeCloseTo(9);
  });
  it("counts highway, tolls and parking for a car", () => {
    const r = computeEvTrip({ ...car, distanceHighway: "45", tolls: "100", parking: "50" });
    expect(r.litres).toBeCloseTo(20);
    expect(r.roundTrip).toBeCloseTo((300 + 100) * 2 + 50);
  });
  it("leaves highway km and tolls out for an e-trike, but keeps parking", () => {
    const input = inputFor("etrike", { ...trip, distanceHighway: "45", tolls: "100", parking: "20" }, { economy: "10", economyHighway: "", loss: "0" });
    expect(computeEvTrip(input).roundTrip).toBeCloseTo(9 * 15 * 2 + 20);
  });
  it("never counts petrol idling", () => {
    expect(computeEvTrip({ ...car, minutesIdle: "60" }).litres).toBeCloseTo(10);
  });
});

describe("validateEv", () => {
  it("speaks in kWh and checks the loss", () => {
    expect(validateEv(car)).toEqual({});
    expect(validateEv({ ...car, economy: "0" }).economy).toMatch(/kWh/);
    expect(validateEv({ ...car, price: "" }).price).toMatch(/kWh/);
    for (const loss of ["", "abc", "91", "100"]) {
      expect(validateEv({ ...car, loss }).loss).toBeTruthy();
      expect(computeEvTrip({ ...car, loss })).toBeNull();
    }
  });
});

it("withoutHighway moves highway km into the distance", () => {
  expect(withoutHighway({ distance: "10.2", distanceHighway: "20.1" })).toMatchObject({ distance: "30.3", distanceHighway: "" });
  const same = { distance: "10", distanceHighway: "" };
  expect(withoutHighway(same)).toBe(same);
});

describe("withHighway", () => {
  const before = { ...DEFAULT_TRIP, distance: "10.2", distanceHighway: "20.1" };
  it("brings back the split", () => {
    expect(withHighway(withoutHighway(before))).toEqual(before);
  });
  it("keeps a distance entered since, and forgets the old split", () => {
    expect(withHighway({ ...withoutHighway(before), distance: "12" })).toEqual({ ...before, distance: "12", distanceHighway: "" });
  });
  it("leaves a trip without a split alone", () => {
    expect(withHighway(DEFAULT_TRIP)).toEqual(DEFAULT_TRIP);
  });
  it("keeps the split out of share links", () => {
    const merged = withoutHighway(before);
    const link = decodeEv(`?${encodeEv("etrike", inputFor("etrike", merged, DEFAULT_SPECS.etrike))}`);
    expect(link.trip).not.toHaveProperty("split");
    expect(link.trip.distance).toBe("30.3");
  });
});

it("budget counts km at the socket, and shows none while the loss is invalid", () => {
  const range = (input) => budgetRange("150", input.price, atSocket(input).economy, atSocket(input).economyHighway);
  expect(range(car).cityKm).toBeCloseTo(90);
  expect(range({ ...car, loss: "" })).toBeNull();
});

it("batteryEconomy reads a battery label", () => {
  expect(batteryEconomy("60", "20", "36")).toEqual({ kwh: 1.2, economy: 30 });
  for (const args of [["", "20", "36"], ["60", "0", "36"], ["60", "20", ""]]) expect(batteryEconomy(...args)).toBeNull();
});

describe("share links", () => {
  it("round-trips both vehicles", () => {
    for (const vehicle of ["car", "etrike"]) {
      const input = inputFor(vehicle, { ...trip, tolls: "120", people: "3" }, { ...DEFAULT_SPECS[vehicle], economy: "8" });
      const link = decodeEv(encodeEv(vehicle, input));
      expect(link.vehicle).toBe(vehicle);
      expect(inputFor(vehicle, { ...DEFAULT_TRIP, ...link.trip }, { ...DEFAULT_SPECS[vehicle], ...link.spec })).toEqual(input);
    }
  });
  it("always carries the vehicle and price", () => {
    expect(encodeEv("etrike", inputFor("etrike", DEFAULT_TRIP, DEFAULT_SPECS.etrike))).toBe(`p=${RATES.home.price.toFixed(2)}&v=etrike`);
  });
  it("ignores junk", () => {
    expect(decodeEv("?utm_source=x")).toBeNull();
    expect(decodeEv("?v=constructor&d=-5")).toBeNull();
    expect(decodeEv("?v=boat&d=5")).toEqual({ vehicle: "car", trip: { distance: "5" }, spec: {} });
  });
});

describe("data", () => {
  it("evs.json has unique ids, sources and plausible figures", () => {
    expect(new Set(evs.map((v) => v.id)).size).toBe(evs.length);
    for (const v of evs) {
      expect(["car", "etrike"]).toContain(v.type);
      expect(v.url).toMatch(/^https:\/\//);
      expect(v.city).toBeGreaterThanOrEqual(3);
      expect(v.city).toBeLessThan(16);
      if (v.type === "car") expect(v.highway).toBeGreaterThanOrEqual(v.city);
      expect(specOf(v).loss).toBe(v.type === "car" ? "10" : "0");
    }
  });
  it("rates.json has a plausible price and source for each place", () => {
    for (const { places } of Object.values(VEHICLES)) for (const p of places) {
      expect(RATES[p].price).toBeGreaterThan(5);
      expect(RATES[p].price).toBeLessThan(80);
      expect(RATES[p].url).toMatch(/^https:\/\//);
    }
  });
});
