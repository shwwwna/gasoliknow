import fallback from "../src/data/prices.json";
import { scrapePrices } from "./scrape.js";

const KV_KEY = "prices";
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

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (url.pathname === "/api/prices") {
      if (request.method !== "GET") return new Response("Method not allowed", { status: 405, headers: { Allow: "GET" } });
      return json(await getPrices(env, ctx));
    }
    return env.ASSETS.fetch(request);
  },
  async scheduled(_event, env, ctx) {
    ctx.waitUntil(refresh(env));
  },
};
