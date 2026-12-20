import { describe, expect, it } from "vitest";
import { decodeInput, encodeInput } from "../src/lib/share.js";
import { DEFAULT_INPUT } from "../src/lib/defaults.js";

describe("share links", () => {
  it("round-trips changed values only", () => {
    const input = { ...DEFAULT_INPUT, distance: "42.5", people: "3", tolls: "120" };
    const qs = encodeInput(input);
    expect(qs).toBe("d=42.5&t=120&n=3");
    expect({ ...DEFAULT_INPUT, ...decodeInput(qs) }).toEqual(input);
  });
  it("is empty for defaults", () => {
    expect(encodeInput(DEFAULT_INPUT)).toBe("");
  });
  it("ignores junk and unknown params", () => {
    expect(decodeInput("?d=abc&p=-5&x=1&e=12")).toEqual({ economy: "12" });
  });
});
