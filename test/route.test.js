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
  const osrmOnly = (body) => vi.fn(async (url) => (url.startsWith("/api/") ? new Response("{}", { status: 503 }) : new Response(JSON.stringify(body))));

  it("uses the Worker's live-traffic route when it has one", async () => {
    const live = { km: 20, highwayKm: 12, minutes: 50, delayMinutes: 18 };
    const fetch = respond(live);
    vi.stubGlobal("fetch", fetch);
    expect(await drivingRoute([{ lon: 121, lat: 14 }, { lon: 122, lat: 15 }])).toEqual(live);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("falls back to OSRM and adds up expressway steps, not numbered city roads", async () => {
    const steps = [
      { distance: 2000, name: "EDSA", ref: "1" },
      { distance: 5000, name: "North Luzon Expressway", ref: "E1" },
      { distance: 3000, name: "Southern Tagalog Arterial Road", ref: "AH26; E2" },
      { distance: 345, name: "Metro Manila Skyway" },
      { distance: 2000, name: "" },
    ];
    vi.stubGlobal("fetch", osrmOnly({ code: "Ok", routes: [{ distance: 12345, duration: 1800, legs: [{ steps }] }] }));
    expect(await drivingRoute([{ lon: 1, lat: 2 }, { lon: 3, lat: 4 }])).toEqual({ km: 12.345, highwayKm: 8.345, minutes: 30, delayMinutes: null, line: [] });
  });
  it("returns the path, split where the expressway starts", async () => {
    const step = (name, ...coordinates) => ({ distance: 1, name, geometry: { coordinates } });
    const steps = [step("EDSA", [1, 1], [2, 2]), step("Ayala Avenue", [2, 2], [3, 3]), step("Metro Manila Skyway", [3, 3], [4, 4])];
    vi.stubGlobal("fetch", osrmOnly({ code: "Ok", routes: [{ distance: 1, duration: 1, legs: [{ steps }] }] }));
    expect((await drivingRoute([{ lon: 1, lat: 1 }, { lon: 4, lat: 4 }])).line).toEqual([
      { highway: false, points: [[1, 1], [2, 2], [2, 2], [3, 3]] },
      { highway: true, points: [[3, 3], [4, 4]] },
    ]);
  });
  it("rejects when no route exists", async () => {
    vi.stubGlobal("fetch", osrmOnly({ code: "NoRoute", routes: [] }));
    await expect(drivingRoute([{ lon: 1, lat: 2 }, { lon: 3, lat: 4 }])).rejects.toThrow(/No driving route/);
  });
});

it("builds an encoded Google Maps link", () => {
  expect(googleMapsUrl(["SM North & EDSA", "Makati"])).toBe(
    "https://www.google.com/maps/dir/?api=1&origin=SM+North+%26+EDSA&destination=Makati&travelmode=driving",
  );
});

it("sends stops in order to every service", async () => {
  const points = [{ lon: 1, lat: 1 }, { lon: 2, lat: 2 }, { lon: 3, lat: 3 }, { lon: 4, lat: 4 }];
  const fetch = vi.fn(async (url) =>
    url.startsWith("/api/") ? new Response("{}", { status: 503 }) : Response.json({ code: "Ok", routes: [{ distance: 1, duration: 1, legs: [] }] }),
  );
  vi.stubGlobal("fetch", fetch);
  await drivingRoute(points);
  expect(new URL(fetch.mock.calls[0][0], "https://x.test").searchParams.get("via")).toBe("2,2;3,3");
  expect(fetch.mock.calls[1][0]).toContain("/1,1;2,2;3,3;4,4?");
  expect(new URL(googleMapsUrl(["A", "B", "C", "D"])).searchParams.get("waypoints")).toBe("B|C");
});
