import { describe, expect, it } from "vitest";
import { computeTrip, toNumber, validate } from "../src/lib/calc.js";
import { DEFAULT_INPUT } from "../src/lib/defaults.js";

const base = { ...DEFAULT_INPUT, distance: "100", economy: "10", price: "60", daysPerWeek: "5", people: "1" };

describe("toNumber", () => {
  it("parses plain and comma numbers", () => {
    expect(toNumber("1,234.5")).toBe(1234.5);
    expect(toNumber(" 7 ")).toBe(7);
  });
  it("rejects blank, negative and junk", () => {
    for (const v of ["", "  ", "-1", "abc", "1e400", null, undefined]) expect(toNumber(v)).toBeNull();
  });
});

describe("validate", () => {
  it("flags zero economy instead of dividing by zero", () => {
    expect(validate({ ...base, economy: "0" }).economy).toBeTruthy();
    expect(computeTrip({ ...base, economy: "0" })).toBeNull();
  });
  it("requires highway economy only when highway km is set", () => {
    expect(validate({ ...base, economyHighway: "" }).economyHighway).toBeUndefined();
    expect(validate({ ...base, distanceHighway: "10", economyHighway: "" }).economyHighway).toBeTruthy();
  });
  it("rejects people below 1 or fractional, and days above 7", () => {
    expect(validate({ ...base, people: "0" }).people).toBeTruthy();
    expect(validate({ ...base, people: "1.5" }).people).toBeTruthy();
    expect(validate({ ...base, daysPerWeek: "8" }).daysPerWeek).toBeTruthy();
  });
});

describe("computeTrip", () => {
  it("computes the basic cost", () => {
    const r = computeTrip(base);
    expect(r.litres).toBe(10);
    expect(r.oneWay).toBe(600);
    expect(r.roundTrip).toBe(1200);
    expect(r.weekly).toBe(6000);
    expect(r.yearly).toBe(6000 * 52);
    expect(r.km).toBe(200);
  });
  it("adds highway, idle, tolls and parking", () => {
    const r = computeTrip({ ...base, distanceHighway: "30", economyHighway: "15", minutesIdle: "30", tolls: "100", parking: "50" });
    expect(r.litres).toBeCloseTo(10 + 2 + 0.475);
    expect(r.oneWay).toBeCloseTo(12.475 * 60 + 100);
    expect(r.roundTrip).toBeCloseTo((12.475 * 60 + 100) * 2 + 50);
  });
  it("splits per person", () => {
    const r = computeTrip({ ...base, people: "4" });
    expect(r.perPerson.roundTrip).toBe(300);
  });
});
