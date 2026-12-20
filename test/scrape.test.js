import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { parseDate, parsePrice, scrapePrices } from "../worker/scrape.js";

const fixture = readFileSync(new URL("./fixtures/price-page.html", import.meta.url), "utf8");

describe("parsePrice", () => {
  it("finds the peso price and nearby date, ignoring scripts and out-of-range numbers", () => {
    expect(parsePrice(fixture)).toEqual({ value: 62.35, asOf: "2025-12-08" });
  });
  it("returns null when nothing plausible is present", () => {
    expect(parsePrice("<p>12 PHP</p><p>500 PHP</p>")).toBeNull();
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
    expect(doc.prices).toEqual({ gasoline: 62.35 });
    expect(doc.asOf).toBe("2025-12-08");
    expect(errors).toEqual(["diesel: HTTP 403"]);
  });
  it("returns no document when everything fails", async () => {
    const { doc } = await scrapePrices(async () => new Response("", { status: 500 }));
    expect(doc).toBeNull();
  });
});
