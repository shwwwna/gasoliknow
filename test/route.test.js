import { afterEach, describe, expect, it, vi } from "vitest";
import { drivingRoute, geocode, googleMapsUrl } from "../src/lib/route.js";

const respond = (body, status = 200) => vi.fn(async () => new Response(JSON.stringify(body), { status }));
afterEach(() => vi.unstubAllGlobals());

describe("geocode", () => {
  it("maps Photon features to labelled points, biased to the Philippines", async () => {
    const fetch = respond({ features: [{ geometry: { coordinates: [121.05, 14.62] }, properties: { name: "Cubao", city: "Quezon City", state: "Metro Manila" } }] });
    vi.stubGlobal("fetch", fetch);
    expect(await geocode("Cubao")).toEqual([{ label: "Cubao, Quezon City, Metro Manila", lon: 121.05, lat: 14.62 }]);
    expect(fetch.mock.calls[0][0]).toContain("bbox=116.9%2C4.5%2C126.7%2C21.2");
  });
  it("explains network failures", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => { throw new TypeError("Failed to fetch"); }));
    await expect(geocode("x")).rejects.toThrow(/Couldn't reach the place search service/);
  });
  it("explains rate limiting", async () => {
    vi.stubGlobal("fetch", respond({}, 429));
    await expect(geocode("x")).rejects.toThrow(/busy/);
  });
});

describe("drivingRoute", () => {
  it("converts OSRM metres and seconds to km and minutes", async () => {
    vi.stubGlobal("fetch", respond({ code: "Ok", routes: [{ distance: 12345, duration: 1800 }] }));
    expect(await drivingRoute({ lon: 1, lat: 2 }, { lon: 3, lat: 4 })).toEqual({ km: 12.345, minutes: 30 });
  });
  it("rejects when no route exists", async () => {
    vi.stubGlobal("fetch", respond({ code: "NoRoute", routes: [] }));
    await expect(drivingRoute({ lon: 1, lat: 2 }, { lon: 3, lat: 4 })).rejects.toThrow(/No driving route/);
  });
});

it("builds an encoded Google Maps link", () => {
  expect(googleMapsUrl("SM North & EDSA", "Makati")).toBe(
    "https://www.google.com/maps/dir/?api=1&origin=SM+North+%26+EDSA&destination=Makati&travelmode=driving",
  );
});
