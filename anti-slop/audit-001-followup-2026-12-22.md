# antislop audit 001, follow-up, 2026-12-22

## Fixes

| No. | Change | Check |
|---|---|---|
| 1 | Car figures now come only from published road tests, each linked. 13 models without a checkable test were removed. Yearly age and "skipped service" percentages removed. Idling moved from 0.8 to 0.95 L per hour (US DOE low end). Uncited highway ratios removed. | 11 entries listed |
| 2 | Controls and links are at least 44px. | No smaller targets at 1200px or 360px |
| 3 | Pointer cursor set once in the base CSS. | None missing |
| 4 | Darker text in light mode, lighter text in dark mode. | No failures measured in either theme. Gradient card not measured; calculated as passing |
| 5 | The rotating "+" stops under reduced motion. | Transition is "none" |
| 6 | Pressed state added. | 1px shift while pressed |
| 7 | Car-name field has a 2px focus ring. | Present |
| 8 | On phones the budget card follows the result. | Result above budget at 360px |

Also run: tests and build pass, no console errors, no horizontal overflow, light and dark screenshots.

## Limits

- The age statement cites [fueleconomy.gov](https://fueleconomy.gov/feg/myths.shtml). The page returned an error when fetched, so the wording was taken from search results.
- The tests are single reviewers' runs under differing conditions, some from earlier model years. Highway figures at a steady 90 km/h are optimistic.
- Not checked: a full keyboard-only pass and a real phone.

## Models that could be added back

Figures below appeared in search results only. The page could not be opened, so open the link and confirm before adding to `src/data/cars.json`.

| Model | City / highway km/L | Link |
|---|---|---|
| Suzuki Jimny 1.5 | 8.6 / 17.6 | https://www.autodeal.com.ph/articles/car-reviews/2019-suzuki-jimny-review |
| Ford Everest 2.0 | 10 / 16.1 | https://www.autodeal.com.ph/articles/car-reviews/2023-ford-everest-sport-review |
| Toyota Raize 1.0 Turbo | 10.5 / 18.6 | https://visor.ph/cars/toyota-raize-1-0-turbo-a-vios-for-the-crossover-era/ |
| Toyota Innova 2.8 | 12.3 / 18.3 | https://www.autoindustriya.com/car-reviews/2021-toyota-innova-2-8-v-6at.html |
| Honda Brio 1.2 | 9 to 10 / 18 | https://www.autoindustriya.com/car-reviews/2019-honda-brio-1-2-rs-cvt.html |

Still without a confirmed test: Avanza, Hilux, Hiace, Xpander, City, BR-V, Dzire, Ranger.
