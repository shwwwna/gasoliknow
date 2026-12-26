# GasoliKnow

How much will this drive cost in gas? A fuel trip-cost calculator for Philippine roads, in pesos and litres.
The page at `/ev` does the same for electric cars and e-trikes, in pesos and kWh.

- One-way, round-trip, weekly, monthly and yearly cost
- City and highway economy, idling in traffic, tolls and parking
- Fuel economy estimate from car model, years in use and upkeep, or from motorcycle model
- Full-tank-to-full-tank km/L check, and how far a peso budget goes
- Carpool split per person
- Route lookup, with up to 5 stops, that fills in city km, expressway km and, with a TomTom key, minutes lost to traffic
- Place suggestions as you type, and the route on a map with its expressway part highlighted
- Current fuel prices served by a Cloudflare Worker, with a bundled fallback
- Saved cars and settings (stored in the browser), shareable links, dark mode

## Stack

Vite + React 19 + Tailwind CSS v4, deployed as a Cloudflare Worker with static assets.
Configuration lives in [`cloudflare.config.ts`](cloudflare.config.ts) and is managed with the [`cf`](https://developers.cloudflare.com/cf/) CLI.

```
index.html      gas page (src/main.jsx, src/App.jsx)
ev.html         electric page: ev.bysnstudio.com, or /ev locally (src/ev.jsx, src/EvApp.jsx)
src/            React app
  lib/          pure logic: calc, share links, storage, route lookup, prices client
  components/   UI
  data/         bundled fallback fuel prices, electricity rates, car and EV estimates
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

Every push to `master` is deployed by [`ci.yml`](.github/workflows/ci.yml) once the tests pass. It needs a repository secret named
`CLOUDFLARE_API_TOKEN` (GitHub: Settings > Secrets and variables > Actions). Create the token in Cloudflare from the
"Edit Cloudflare Workers" template, limited to the account that holds the `gasoliknow` Worker.

To deploy by hand:

```bash
npx cf auth login --no-browser   # once
npm run deploy                   # vite build && cf deploy --prebuilt
```

`cf deploy` provisions the `PRICES` KV namespace on first deploy. The cron trigger refreshes prices every 6 hours.

## Route lookup and traffic

"Find distance" finds places with Photon, then asks the Worker's `/api/route` for a TomTom route with live traffic. Without a key,
or if TomTom fails, it uses OSRM: distance and expressway km still fill in, but not traffic. Expressways are roads with an
E-number (E1, E2...) or an expressway name in OpenStreetMap, or TomTom's motorway sections.

Up to 5 stops can go between start and destination, driven in the order entered. A round trip counts them both ways.

Traffic minutes are the travel time now minus the travel time with no traffic. The cost formula counts them as idling.

To turn on live traffic:

1. Get a free key at [developer.tomtom.com](https://developer.tomtom.com). The free tier is 20,000 routing requests a month.
2. Local: put `TOMTOM_KEY=...` in `.dev.vars` (ignored by git).
3. Production: add `TOMTOM_KEY` to the `gasoliknow` Worker in the Cloudflare dashboard, with type **Secret** (not Text), then
   deploy. `cloudflare.config.ts` already lists it.

## Map

The route is drawn with [MapLibre](https://maplibre.org) on [OpenFreeMap](https://openfreemap.org) tiles. Both are free, with
no account, key or card. OpenFreeMap runs on donations and has no view limits, but no uptime guarantee either: if it is
down, the page says the map couldn't load and the distance still fills in.

`src/components/RouteMap.jsx` recolours its light and dark styles with the page's own colours. The map library is large, so it
loads only once a route is found. Place suggestions come from Photon after 3 letters and a pause in typing.

### Mapbox on the gas page

With a Mapbox token, step 1 of the gas page becomes stacked From and To boxes over a Mapbox map (`TripPlanner.jsx`, `TripMap.jsx`),
with suggestions from the Mapbox Search Box API. The route still comes from TomTom or OSRM. Without a token the gas page uses the
search and map above, as the electric page always does.

The map's look is [`src/data/map-theme.json`](src/data/map-theme.json): a Mapbox style whose colours are names like `@road`, plus a light and a dark
palette that fill them in. Labels use the page's font, and petrol stations show as orange dots when zoomed in.

1. Create a public token (`pk.`) in the [Mapbox console](https://console.mapbox.com) and limit it to the site's URLs.
2. Local: put `VITE_MAPBOX_TOKEN=pk...` in `.env.local` (ignored by git) and restart `npm run dev`.
3. Production: add a GitHub Actions repository **variable** named `VITE_MAPBOX_TOKEN`. It is read at build time.

Ctrl-clicking the map (Command on a Mac) adds a stop, Alt-clicking a pin removes it, and rows drag by their letter to reorder.

Mapbox doesn't list the Philippines among the countries its Search Box covers and lacks some districts, such as Cubao. Photon adds
those, and answers alone when Mapbox finds nothing.
Map loads and searches count towards the Mapbox account's free tier, and the map loads on every visit to the page.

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

## Electric cars and e-trikes

`src/lib/ev.js` reuses the gas formula, with km/kWh in place of km/L and a charging loss:

```
kWh = (city km ÷ city km/kWh + highway km ÷ highway km/kWh) ÷ (1 − charging loss)
```

There is no traffic field: the idling rate below is a petrol engine's, and the EV tests were mostly driven in slow traffic already.
E-trikes have no highway or toll fields, because the LTO [bars them from national roads](https://www.philstar.com/nation/2026/05/02/2525008/lto-clarifies-e-bike-e-trike-ban).

**Rates** in [`src/data/rates.json`](src/data/rates.json) are typed in by hand, not scraped. Meralco changes its rate every month, so
update `home` (price, month, link) monthly, and `ac` and `dc` when ACMobility announces new prices.

**Models** in [`src/data/evs.json`](src/data/evs.json) follow the same rule as cars: add one only with a test you have read.

- Cars: km/kWh at the battery, from CarGuide.PH and Top Gear PH. Most tests give one figure, stored as both `city` and `highway`.
  A second figure counts as `highway` only if the test calls it highway or averaged 40 km/h or more.
- E-trikes: km/kWh at the wall socket, from two University of the Philippines studies in 2019. The figure is the short route at a 250 kg load.

**Charging loss** is 10% for cars ([fueleconomy.gov](https://www.fueleconomy.gov/feg/atv-ev.shtml), combined driving). That page returned an
error when fetched, so the figure was taken from search results. For e-trikes measured at the battery it is 34%, the median of the 24
tests in the [UP Los Baños study](https://ncts.upd.edu.ph/tssp/wp-content/uploads/2019/11/TSSP-2019-Vol2-No2-03-Mariano-Sundo-Madlangbayan-Alfonso-Vergel-Abaya.pdf)
that metered both the socket and the battery. They ranged from 7% to 67%.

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
