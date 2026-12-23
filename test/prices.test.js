import { describe, expect, it } from "vitest";
import { initialFuel } from "../src/lib/prices.js";

describe("initialFuel", () => {
  it("follows gasoline on a first visit or an untouched default price", () => {
    expect(initialFuel({ hasUrl: false, storedInput: null })).toBe("gasoline");
    expect(initialFuel({ hasUrl: false, storedInput: { price: "60" } })).toBe("gasoline");
  });
  it("keeps typed and shared prices", () => {
    expect(initialFuel({ hasUrl: false, storedInput: { price: "71.5" } })).toBeNull();
    expect(initialFuel({ hasUrl: false, storedInput: { price: "60" }, storedFuel: null })).toBeNull();
    expect(initialFuel({ hasUrl: true, storedInput: null, storedFuel: "diesel" })).toBeNull();
  });
  it("restores the saved fuel and ignores unknown ones", () => {
    expect(initialFuel({ hasUrl: false, storedInput: { price: "80" }, storedFuel: "diesel" })).toBe("diesel");
    expect(initialFuel({ hasUrl: false, storedInput: { price: "80" }, storedFuel: "kerosene" })).toBeNull();
  });
});
