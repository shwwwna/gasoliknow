import fallback from "../src/data/prices.json";
import { parsePoint, parseStops, trafficRoute } from "./route.js";
import { scrapePrices } from "./scrape.js";

const KV_KEY = "prices";
const GAS_HOST = "gas.bysnstudio.com";
const EV_HOST = "ev.bysnstudio.com";
const EV_PATHS = ["/ev", "/ev/", "/ev.html"];
const STALE_MS = 2 * 24 * 60 * 60 * 1000;

const json = (body, maxAge = 3600) =>
  new Response(JSON.stringify(body), {
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": `public, max-age=${maxAge}` },
  });

async function refresh(env) {
  const { doc, errors } = await scrapePrices();
  if (errors.length) console.warn("price scrape issues:", errors.join("; "));
  if (doc && env.PRICES) {
    // Merge with the last good document so one failing source keeps its old value.
    const prev = (await env.PRICES.get(KV_KEY, "json")) ?? {};
    doc.prices = { ...(prev.prices ?? {}), ...doc.prices };
    await env.PRICES.put(KV_KEY, JSON.stringify(doc));
  }
  return doc;
}

async function getPrices(env, ctx) {
  const stored = env.PRICES ? await env.PRICES.get(KV_KEY, "json") : null;
  if (stored) {
    if (Date.now() - Date.parse(stored.fetchedAt) > STALE_MS) ctx.waitUntil(refresh(env));
    return stored;
  }
  // First request (or no KV bound): try once inline, else serve the bundled file.
  const fresh = await refresh(env).catch(() => null);
  return fresh ?? fallback;
}

/** Errors here are expected (no key, quota used up): the app then falls back to OSRM. */
async function getRoute(url, env) {
  const fail = (status, error) => Response.json({ error }, { status, headers: { "Cache-Control": "no-store" } });
  if (!env.TOMTOM_KEY) return fail(503, "Live traffic is not set up.");
  const from = parsePoint(url.searchParams.get("from"));
  const to = parsePoint(url.searchParams.get("to"));
  const stops = parseStops(url.searchParams.get("via"));
  if (!from || !to || !stops) return fail(400, "from, to and up to 5 via points must be lon,lat in the Philippines.");
  try {
    return json(await trafficRoute([from, ...stops, to], env.TOMTOM_KEY), 300);
  } catch (e) {
    console.warn("traffic route failed:", e.message);
    return fail(502, "Live traffic is unavailable.");
  }
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/prices") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return json(await getPrices(env, ctx));
    }
    if (url.pathname === "/api/route") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return getRoute(url, env);
    }
    // The electric page has one public address. The query is kept so old share links still work.
    if ((url.hostname === GAS_HOST || url.hostname === EV_HOST) && EV_PATHS.includes(url.pathname)) {
      return Response.redirect(`https://${EV_HOST}/${url.search}`, 301);
    }
    // ev.bysnstudio.com serves the electric page at its root.
    if (url.hostname === EV_HOST && url.pathname === "/") {
      // "/ev" (not "/ev.html"): asset serving redirects .html paths to their clean URL.
      return env.ASSETS.fetch(new Request(new URL("/ev", url), request));
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(refresh(env));
  },
};
