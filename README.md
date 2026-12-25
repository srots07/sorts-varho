# SORTS VAHRO

A trip planner for India: route, three plans, day-by-day timetable, budget, stays, food, fuel, sights and safety.

## The four parts

| Folder | What it is | Start it | Address |
|---|---|---|---|
| [apps/web](apps/web) | Website, with its own login page | `npm run dev:web` | http://localhost:3000 |
| [apps/mobile](apps/mobile) | Android and iPhone app, with its own login screen | `npm run dev:mobile` | Expo Go on your phone |
| [apps/api](apps/api) | Backend used by both | `npm run dev:api` | http://localhost:4000 |
| [packages/core](packages/core) | Trip logic and data shared by all three | (no server) | - |

## First run

```
npm install
npm install --prefix apps/mobile
npm run dev            # backend and website together
npm run dev:mobile     # second terminal: the phone app, scan the code with Expo Go
```

**Install on Windows:** open http://localhost:3000 in Edge or Chrome and choose the install icon in the address bar. SORTS VAHRO then opens in its own window from the Start menu. It still needs the backend and website running. After launch it installs the same way from the public https address.

Planning works without any keys. Login and account-saved trips need Supabase:

1. Copy `.env.example` to `.env.local` and fill it in (website and backend).
2. Copy `apps/mobile/.env.example` to `apps/mobile/.env` and fill it in (mobile).
3. Run `supabase/migrations/0001_init.sql` in the Supabase SQL editor.
4. `npm run seed`

## Checks

```
npm test               # trip engine and backend
npm run typecheck      # core, backend, website
npm run typecheck --prefix apps/mobile
npm run build          # website
```

## Read next

- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how it fits together and where new code goes
- [docs/ROADMAP.md](docs/ROADMAP.md): steps to finish
- [docs/API-STEPS.md](docs/API-STEPS.md): outside services and accounts

## Not ready for the public

- Fuel, food, stays, toilets, hospitals, police and sights come from our own file, `apps/api/data/places.gz` (OpenStreetMap, 24 December 2026). Refresh it about once a month with `scripts/build-places.py`. The free servers for routes (OSRM) and place names (Nominatim) are for light use only.
- Open-Meteo's free API is for non-commercial use.
- In development, the map backgrounds (OpenFreeMap streets, OpenTopoMap terrain) use OpenStreetMap data, which does not show India's borders as Indian law requires.
- Safety rules marked "not verified" in `packages/core/src/data/rules.ts` need official confirmation.
- Prices, fees, opening hours and month ratings are estimates entered by hand.
- Accounts: no way to delete your own account yet. Add it before login is switched on.
- The public site hides border lines, country and state names and the terrain map; have the map checked before relying on that.
