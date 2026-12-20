/**
 * Live fuel price scraping. Sources publish HTML, not an API, so every parser
 * is defensive: a value is accepted only if it falls within a plausible range.
 * Anything else returns null and the caller keeps the last good or bundled data.
 */
export const MIN_PRICE = 30;
export const MAX_PRICE = 150;

export const SOURCES = {
  gasoline: "https://www.globalpetrolprices.com/Philippines/gasoline_prices/",
  diesel: "https://www.globalpetrolprices.com/Philippines/diesel_prices/",
};

const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

const stripTags = (html) =>
  html
    .replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

/** Parse "08-Dec-2025" or "December 8, 2025" into "2025-12-08". */
export function parseDate(text) {
  let m = text.match(/\b(\d{1,2})[-\s]([A-Za-z]{3})[A-Za-z]*[-\s](\d{4})\b/);
  if (m && MONTHS[m[2].toLowerCase()] !== undefined) return iso(+m[3], MONTHS[m[2].toLowerCase()], +m[1]);
  m = text.match(/\b([A-Za-z]{3})[A-Za-z]*\.?\s+(\d{1,2}),\s*(\d{4})\b/);
  if (m && MONTHS[m[1].toLowerCase()] !== undefined) return iso(+m[3], MONTHS[m[1].toLowerCase()], +m[2]);
  return null;
}
const iso = (y, mo, d) => (d >= 1 && d <= 31 ? `${y}-${String(mo + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}` : null);

/**
 * Extract a per-litre peso price from a page. Looks for a number directly
 * followed by "Philippine Peso" or "PHP", the wording price-tracker pages use.
 */
export function parsePrice(html) {
  const text = stripTags(html);
  const re = /(\d{2,3}(?:\.\d{1,3})?)\s*(?:Philippine\s+Pesos?|PHP)\b/gi;
  for (const m of text.matchAll(re)) {
    const value = Number(m[1]);
    if (value >= MIN_PRICE && value <= MAX_PRICE) {
      const around = text.slice(Math.max(0, m.index - 300), m.index + 300);
      return { value: Math.round(value * 100) / 100, asOf: parseDate(around) };
    }
  }
  return null;
}

/** Scrape all sources. Returns a prices document, or null if nothing parsed. */
export async function scrapePrices(fetchImpl = fetch) {
  const prices = {};
  const dates = [];
  const errors = [];
  await Promise.all(
    Object.entries(SOURCES).map(async ([fuel, url]) => {
      try {
        const res = await fetchImpl(url, { headers: { "User-Agent": "GasoliKnow price check (+https://github.com/shwwwna/gasoliknow)", Accept: "text/html" }, cf: { cacheTtl: 3600 } });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const parsed = parsePrice(await res.text());
        if (!parsed) throw new Error("no price found");
        prices[fuel] = parsed.value;
        if (parsed.asOf) dates.push(parsed.asOf);
      } catch (e) {
        errors.push(`${fuel}: ${e.message}`);
      }
    }),
  );
  if (!Object.keys(prices).length) return { doc: null, errors };
  return {
    doc: {
      asOf: dates.sort().at(-1) ?? null,
      fetchedAt: new Date().toISOString(),
      source: "GlobalPetrolPrices.com (national average)",
      sourceUrl: SOURCES.gasoline,
      estimate: false,
      prices,
    },
    errors,
  };
}
