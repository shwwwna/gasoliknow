import { expect, it } from "vitest";
import { computeTrip, tripView } from "../src/lib/calc.js";
import { DEFAULT_INPUT } from "../src/lib/defaults.js";

it("itemises both trip types so the parts add up to the total", () => {
  const input = { ...DEFAULT_INPUT, distanceHighway: "20", tolls: "120", parking: "50" };
  const result = computeTrip(input);
  for (const way of ["round", "one"]) {
    const v = tripView(result, input, way);
    expect(v.fuel + v.tolls + v.parking).toBeCloseTo(v.total);
  }
  expect(tripView(result, input, "one")).toMatchObject({ km: 35, tolls: 120, parking: 0 });
  expect(tripView(result, input, "round")).toMatchObject({ km: 70, tolls: 240, parking: 50 });
  expect(tripView(null, input, "one")).toBeNull();
});
