import { afterEach, describe, expect, it, vi } from "vitest";
import worker from "../worker/index.js";
import fallback from "../src/data/prices.json";

const ctx = () => ({ waitUntil: vi.fn() });
const kv = (initial) => {
  const store = new Map(initial ? [["prices", JSON.stringify(initial)]] : []);
  return { get: vi.fn(async (k) => (store.has(k) ? JSON.parse(store.get(k)) : null)), put: vi.fn(async (k, v) => store.set(k, v)), store };
};
const req = (path, method = "GET") => new Request(`https://example.test${path}`, { method });
afterEach(() => vi.unstubAllGlobals());

describe("worker /api/prices", () => {
  it("serves fresh KV data without scraping", async () => {
    const doc = { fetchedAt: new Date().toISOString(), prices: { gasoline: 61 } };
    const c = ctx();
    const res = await worker.fetch(req("/api/prices"), { PRICES: kv(doc) }, c);
    expect(await res.json()).toEqual(doc);
    expect(c.waitUntil).not.toHaveBeenCalled();
  });
  it("serves stale KV data and refreshes in the background", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 503 })));
    const doc = { fetchedAt: "2020-01-01T00:00:00Z", prices: { gasoline: 61 } };
    const c = ctx();
    const res = await worker.fetch(req("/api/prices"), { PRICES: kv(doc) }, c);
    expect((await res.json()).prices.gasoline).toBe(61);
    expect(c.waitUntil).toHaveBeenCalledOnce();
  });
  it("falls back to bundled prices when nothing is stored and scraping fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
    const res = await worker.fetch(req("/api/prices"), {}, ctx());
    expect(await res.json()).toEqual(fallback);
    expect(res.headers.get("Cache-Control")).toContain("max-age");
  });
  it("rejects non-GET", async () => {
    expect((await worker.fetch(req("/api/prices", "POST"), {}, ctx())).status).toBe(405);
  });
  it("cron keeps the last good value for a fuel whose source failed", async () => {
    const page = "<p>The current gasoline price in the Philippines is PHP 63.10 per liter.</p>";
    vi.stubGlobal("fetch", vi.fn(async (url) => (String(url).includes("diesel") ? new Response("", { status: 500 }) : new Response(page))));
    const store = kv({ fetchedAt: "2020-01-01T00:00:00Z", prices: { gasoline: 50, diesel: 55 } });
    const c = ctx();
    await worker.scheduled({}, { PRICES: store }, c);
    await c.waitUntil.mock.calls[0][0];
    expect(JSON.parse(store.store.get("prices")).prices).toEqual({ gasoline: 63.1, diesel: 55 });
  });
});

describe("worker /api/route", () => {
  const path = "/api/route?from=121,14&to=121,14.02";
  const env = { TOMTOM_KEY: "k" };
  const route = {
    summary: { lengthInMeters: 2300, travelTimeInSeconds: 900, noTrafficTravelTimeInSeconds: 300 },
    legs: [{ points: [14, 14.01, 14.02].map((latitude) => ({ latitude, longitude: 121 })) }],
    sections: [{ startPointIndex: 1, endPointIndex: 2, sectionType: "MOTORWAY" }, { startPointIndex: 0, endPointIndex: 2, sectionType: "TRAVEL_MODE" }],
  };

  it("returns distance, motorway km and traffic delay", async () => {
    const fetch = vi.fn(async () => Response.json({ routes: [route] }));
    vi.stubGlobal("fetch", fetch);
    const body = await (await worker.fetch(req(path), env, ctx())).json();
    expect(body).toMatchObject({ km: 2.3, minutes: 15, delayMinutes: 10 });
    expect(body.highwayKm).toBeCloseTo(1.112, 2);
    expect(body.line).toEqual([
      { highway: false, points: [[121, 14], [121, 14.01]] },
      { highway: true, points: [[121, 14.01], [121, 14.02]] },
    ]);
    expect(fetch.mock.calls[0][0]).toContain("/14,121:14.02,121/json?");
  });
  it("routes through stops, and refuses bad ones or more than 5", async () => {
    const fetch = vi.fn(async () => Response.json({ routes: [route] }));
    vi.stubGlobal("fetch", fetch);
    const status = async (via) => (await worker.fetch(req(`${path}&via=${via}`), env, ctx())).status;
    expect(await status("121.1,14.1;121.2,14.2")).toBe(200);
    expect(fetch.mock.calls[0][0]).toContain("/14,121:14.1,121.1:14.2,121.2:14.02,121/json?");
    expect(await status("121,14;2.35,48.85")).toBe(400);
    expect(await status(Array(6).fill("121,14").join(";"))).toBe(400);
    expect(fetch).toHaveBeenCalledOnce();
  });
  it("answers 503 without a key and 502 when TomTom fails", async () => {
    vi.stubGlobal("fetch", vi.fn(async () => new Response("", { status: 403 })));
    expect((await worker.fetch(req(path), {}, ctx())).status).toBe(503);
    expect((await worker.fetch(req(path), env, ctx())).status).toBe(502);
  });
  it("rejects bad points and points outside the Philippines", async () => {
    expect((await worker.fetch(req("/api/route?from=2.35,48.85&to=121,14"), env, ctx())).status).toBe(400);
    expect((await worker.fetch(req("/api/route?from=abc"), env, ctx())).status).toBe(400);
  });
});
