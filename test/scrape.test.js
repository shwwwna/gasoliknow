import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDate, parsePrice, scrapePrices } from "../worker/scrape.js";

const fixture = readFileSync(new URL("./fixtures/price-page.html", import.meta.url), "utf8");

describe("parsePrice", () => {
  it("reads the current price and its date, ignoring scripts and historical figures", () => {
    expect(parsePrice(fixture)).toEqual({ value: 76.3, asOf: "2026-12-14" });
  });
  it("reads the diesel wording, including prices above 150", () => {
    const page = "<p>The current price of diesel fuel in the Philippines is PHP 153.70 per liter.</p>";
    expect(parsePrice(page)?.value).toBe(153.7);
  });
  it("returns null when nothing plausible is present", () => {
    expect(parsePrice("<p>The average price is PHP 59.39 per liter.</p>")).toBeNull();
    expect(parsePrice("<p>The current price is PHP 500.00 per liter.</p>")).toBeNull();
    expect(parsePrice("<p>Access denied</p>")).toBeNull();
  });
});

describe("parseDate", () => {
  it("handles both formats", () => {
    expect(parseDate("as of 8-Dec-2025")).toBe("2025-12-08");
    expect(parseDate("December 15, 2025")).toBe("2025-12-15");
    expect(parseDate("nothing")).toBeNull();
  });
});

describe("scrapePrices", () => {
  it("keeps successful fuels when another fails", async () => {
    const fake = async (url) =>
      url.includes("diesel") ? new Response("blocked", { status: 403 }) : new Response(fixture, { status: 200 });
    const { doc, errors } = await scrapePrices(fake);
    expect(doc.prices).toEqual({ gasoline: 76.3 });
    expect(doc.asOf).toBe("2026-12-14");
    expect(errors).toEqual(["diesel: HTTP 403"]);
  });
  it("returns no document when everything fails", async () => {
    const { doc } = await scrapePrices(async () => new Response("", { status: 500 }));
    expect(doc).toBeNull();
  });
});
