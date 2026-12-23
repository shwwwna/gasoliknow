# GasoliKnow

How much will this drive cost in gas? A fuel trip-cost calculator for Philippine roads, in pesos and litres.

- One-way, round-trip, weekly, monthly and yearly cost
- City and highway economy, idling in traffic, tolls and parking
- Fuel economy estimate from car model, years in use and upkeep, or from motorcycle model
- Full-tank-to-full-tank km/L check, and how far a peso budget goes
- Carpool split per person
- Route lookup that fills in city km, expressway km and, with a TomTom key, minutes lost to traffic
- Current fuel prices served by a Cloudflare Worker, with a bundled fallback
- Saved cars and settings (stored in the browser), shareable links, dark mode

## Stack

Vite + React 19 + Tailwind CSS v4, deployed as a Cloudflare Worker with static assets.
Configuration lives in [`cloudflare.config.ts`](cloudflare.config.ts) and is managed with the [`cf`](https://developers.cloudflare.com/cf/) CLI.

```
src/            React app
  lib/          pure logic: calc, share links, storage, route lookup, prices client
  components/   UI
  data/         bundled fallback fuel prices and car estimates
worker/         Cloudflare Worker: /api/prices (and the cron that refreshes them), /api/route
test/           Vitest unit tests
```

## Develop

Requires Node 22+.

```bash
npm install
npm run dev     # app + Worker locally at http://localhost:5173
npm test
npm run build
```

## Deploy

```bash
npx cf auth login --no-browser   # once (CI: set CLOUDFLARE_API_TOKEN)
npm run deploy                   # vite build && cf deploy --prebuilt
```

`cf deploy` provisions the `PRICES` KV namespace on first deploy. The cron trigger refreshes prices every 6 hours.

## Route lookup and traffic

"Find distance" finds places with Photon, then asks the Worker's `/api/route` for a TomTom route with live traffic. Without a key,
or if TomTom fails, it uses OSRM: distance and expressway km still fill in, but not traffic. Expressways are roads with an
E-number (E1, E2...) or an expressway name in OpenStreetMap, or TomTom's motorway sections.

Traffic minutes are the travel time now minus the travel time with no traffic. The cost formula counts them as idling.

To turn on live traffic:

1. Get a free key at [developer.tomtom.com](https://developer.tomtom.com). The free tier is 20,000 routing requests a month.
2. Local: put `TOMTOM_KEY=...` in `.dev.vars` (ignored by git).
3. Production: add `TOMTOM_KEY` to the `gasoliknow` Worker in the Cloudflare dashboard, with type **Secret** (not Text), then
   deploy. `cloudflare.config.ts` already lists it.

## Fuel prices

`worker/scrape.js` scrapes national average gasoline and diesel prices from the pages in `SOURCES`.
It reads only the page's current-price sentence, and accepts a value only between ₱30 and ₱200 per litre. Otherwise the Worker keeps the last good value in KV, or serves
[`src/data/prices.json`](src/data/prices.json). If scraping stops working, either update the parser and its test
(`test/scrape.test.js`), or edit `prices.json` by hand and set `"estimate": false` and `"asOf"` to the date of the prices.

Check that your use of any scraped source complies with that site's terms. GlobalPetrolPrices' terms bar third parties from
distributing its data without consent, so ask them, especially before any commercial use.

## How the cost is calculated

```
litres     = city km ÷ city km/L + highway km ÷ highway km/L + idle minutes ÷ 60 × 0.95
one way    = litres × price per litre + tolls
round trip = one way × 2 + parking
monthly    = round trip × days per week × 52 ÷ 12
```

## Car and motorcycle estimates

[`src/data/cars.json`](src/data/cars.json) holds figures from published Philippine road tests, one per model, each with its
link. They are single reviewers' runs under different conditions, not standard ratings, so add a model only with a test
you have read that gives both a city and a highway figure.

Motorcycles (`"type": "motorcycle"`) are the exception: the reviews found give one measured figure, so it is stored as both
`city` and `highway`. Upkeep and years don't apply to them. The idling rate below is a car's, so it overstates a
motorcycle's fuel use in traffic.

Years in use do not change the figure: [fueleconomy.gov](https://fueleconomy.gov/feg/myths.shtml) says a maintained car
loses little even at 10 to 15 years and gives no yearly rate. "Noticeably out of tune" removes about 4%, the
[US DOE average](https://www.energy.gov/sites/default/files/2021-12/ES-ConsumerGuide-Fuel-Economy-Tips-508.pdf).
