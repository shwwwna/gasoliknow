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
