# SORTS VAHRO: what to add, step by step

## Already connected (no key needed, development use only)

| Service | Used for | Code |
|---|---|---|
| OSRM | Road route and distance | `apps/api/src/providers/` |
| Nominatim | Finding places by name | same |
| Overpass | Fuel, food, stays, hospitals, police (often overloaded) | same |
| Open-Meteo | Forecast, about 16 days ahead | same |
| MapLibre + OpenFreeMap (street map), OpenTopoMap (terrain) | Map | `apps/web/src/components/trip/PlanMap.tsx`, `apps/mobile/src/lib/mapPage.ts` |

The backend is a separate Node server (`apps/api`), not FastAPI. The trip engine is plain TypeScript, so a mobile app can reuse it.

## Built and waiting for your key

Add the key to `.env.local`, restart `npm run dev`, then run `npm run check:apis`. It calls every service once and prints what works.

| Service | What it adds | Key | Limits |
|---|---|---|---|
| Open Charge Map | EV chargers with connector and power, on the map and lists | `OPENCHARGEMAP_API_KEY` | Free |
| data.gov.in | Air quality from the nearest CPCB station within 10 km | `DATA_GOV_IN_API_KEY` | Free |
| IMD | Official warnings for the destination's district, next 5 days | `IMD_API_KEY` | Needs an approved IMD account |
| Google | More stays and restaurants (lists only), air quality | `GOOGLE_MAPS_API_KEY` | Paid after the free amount; may not be shown on our map or stored |
| Foursquare | More stays and restaurants | `FOURSQUARE_API_KEY` | Paid after the free amount; may not be stored |
| Mappls | More stays and restaurants | `MAPPLS_API_KEY` | See your Mappls plan |

Official alerts work without a key: SACHET, the public feed of the National Disaster Management Authority, which includes IMD warnings (`apps/api/src/providers/sachet.ts`). So the IMD key is optional. No reuse terms were found for the feed, so ask NDMA before earning money with it.

Air quality already works without a key, from Open-Meteo's estimate.

Links only, because there is no public API to connect: 112 India (call button), BEE EV Yatra, Booking.com, Agoda.

## Steps

Finish and test one step before starting the next. Put every key in a file named `.env.local` in the project root. It is ignored by git. Do not paste keys into chat or code. The code reads the Supabase names and the names in the table above.

| Step | Add | You do | Code work | Done when |
|---|---|---|---|---|
| 1 | Supabase (database) | Create a project in the Mumbai region at https://supabase.com/dashboard. Save `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only) | Run `supabase/migrations`, load states and destinations | Tables hold data |
| 2 | India map data | Nothing | Done: `scripts/build-places.py` makes `apps/api/data/places.gz`; run it again about once a month | Done: 10 test routes load without Overpass |
| 3 | Login | Turn on Google and email sign-in in Supabase | Sign-in screen; save trips to the account | A trip saved on one device opens on another |
| 4 | Open Charge Map (EV) | Get a key at https://openchargemap.org/profile/applications. Save `OPENCHARGEMAP_API_KEY` | Done: see the table above | EV plan names a real charger |
| 5 | Admin page | Decide who checks data | Add and edit places, prices, rules | A new destination is added without code |
| 6 | Licensed map, route and weather services | Choose Google, Mappls or another; set a spend limit and billing alert. Buy a commercial weather plan | Swap providers in `apps/api/src/providers/` and the map component | No public demo server is used; India's borders show correctly |
| 7 | Hosting and error tracking | Vercel (or similar) and Sentry accounts | Deploy, rate limits | The site is live |
| 8 | Android and iOS (Expo), push alerts (Firebase) | Developer accounts for both stores | Mobile screens, offline trips | A saved trip opens without signal |
| 9 | Booking partners | Apply to Booking.com or Agoda, and a bus partner such as redBus | Live prices and booking links | Prices shown come from the partner |
| 10 | AI helper (optional), payments (Razorpay) | Only when needed | Explains plans; does not calculate them | - |

## Do not plan around these without written approval

- IRCTC and state bus sites: no open public API. Link to their booking pages.
- Booking.com and Agoda: partner approval needed for prices and availability.
- Zomato: I know of no public API you can sign up for.
- Live fuel price and charger availability: needs a data partner.
- IMD: check access terms, registration and IP allow-listing before relying on it.
