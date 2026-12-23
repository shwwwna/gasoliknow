import { describe, expect, it } from "vitest";
import cars from "../src/data/cars.json";
import { budgetRange, estimateEconomy, measureEconomy } from "../src/lib/economy.js";

const car = { city: 10, highway: 16 };

describe("estimateEconomy", () => {
  it("keeps the tested figures whatever the age, and flags ages past the guidance", () => {
    expect(estimateEconomy(car, "0", "good")).toEqual({ city: 10, highway: 16, pastGuidance: false });
    expect(estimateEconomy(car, "15", "good").pastGuidance).toBe(false);
    expect(estimateEconomy(car, "16", "good")).toEqual({ city: 10, highway: 16, pastGuidance: true });
  });
  it("takes off the DOE tuning average", () => {
    expect(estimateEconomy({ city: 10.4, highway: 20.8 }, "3", "untuned")).toMatchObject({ city: 10, highway: 20 });
  });
  it("returns null without a car or valid years", () => {
    expect(estimateEconomy(undefined, "3", "good")).toBeNull();
    for (const y of ["", "-1", "abc", "41"]) expect(estimateEconomy(car, y, "good")).toBeNull();
  });
});

describe("measureEconomy", () => {
  it("divides km by litres", () => {
    expect(measureEconomy("420", "35")).toBe(12);
    expect(measureEconomy("420", "0")).toBeNull();
    expect(measureEconomy("", "35")).toBeNull();
  });
});

describe("budgetRange", () => {
  it("converts pesos to litres and km", () => {
    expect(budgetRange("600", "60", "10", "15")).toEqual({ litres: 10, cityKm: 100, highwayKm: 150 });
    expect(budgetRange("600", "60", "10", "").highwayKm).toBeNull();
    expect(budgetRange("600", "0", "10", "15")).toBeNull();
  });
});

describe("cars.json", () => {
  it("has unique ids and plausible figures", () => {
    expect(new Set(cars.map((c) => c.id)).size).toBe(cars.length);
    for (const c of cars) {
      expect(["gasoline", "diesel"]).toContain(c.fuel);
      expect(c.city).toBeGreaterThan(5);
      if (c.type === "motorcycle") {
        // One tested figure, stored for both.
        expect(c.highway).toBe(c.city);
        expect(c.city).toBeLessThan(70);
      } else {
        expect(c.highway).toBeGreaterThan(c.city);
        expect(c.highway).toBeLessThan(30);
      }
      expect(c.url).toMatch(/^https:\/\//);
    }
  });
});
