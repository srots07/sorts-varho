# SORTS VAHRO: what to add, step by step

## Already connected (no key needed, development use only)

| Service | Used for | Code |
|---|---|---|
| OSRM | Road route and distance | `apps/api/src/providers/` |
| Nominatim | Finding places by name | same |
| Overpass | Fuel, food, stays, hospitals, police (often overloaded) | same |
| Open-Meteo | Forecast, about 16 days ahead | same |
| OpenStreetMap tiles + Leaflet | Map | `apps/web/src/components/trip/PlanMap.tsx`, `apps/mobile/src/lib/mapPage.ts` |

The backend is a separate Node server (`apps/api`), not FastAPI. The trip engine is plain TypeScript, so a mobile app can reuse it.

## Steps

Finish and test one step before starting the next. Put every key in a file named `.env.local` in the project root. It is ignored by git. Do not paste keys into chat or code. The variable names below are proposed; the code does not read them yet.

| Step | Add | You do | Code work | Done when |
|---|---|---|---|---|
| 1 | Supabase (database) | Create a project in the Mumbai region at https://supabase.com/dashboard. Save `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (server only) | Run `supabase/migrations`, load states and destinations | Tables hold data |
| 2 | India map data in your database | Download from https://download.geofabrik.de/asia/india.html (large file) | Import fuel, EV, food, toilets, stays, hospitals, police; search them with PostGIS | Fuel stops load on every test route without Overpass |
| 3 | Login | Turn on Google and email sign-in in Supabase | Sign-in screen; save trips to the account | A trip saved on one device opens on another |
| 4 | Open Charge Map (EV) | Get a key at https://openchargemap.org. Save `OPENCHARGEMAP_API_KEY` | Import chargers with connector type and power | EV plan names a real charger |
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
