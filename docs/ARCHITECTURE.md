# SORTS VAHRO architecture

## The picture

```mermaid
flowchart TB
  subgraph Screens
    W["Website<br/>apps/web"]
    M["Android and iOS<br/>apps/mobile"]
  end
  subgraph Server
    A["Backend<br/>apps/api"]
  end
  C["Shared trip logic<br/>packages/core"]
  S[("Supabase<br/>login and database")]
  X["Outside services<br/>route, places, weather"]

  W -- "trip requests, saved trips" --> A
  M -- "trip requests, saved trips" --> A
  W -- "sign in" --> S
  M -- "sign in" --> S
  A -- "reads and writes trips" --> S
  A --> X
  A --> C
  W --> C
  M --> C
```

## Folder map

```
apps/
  web/src/
    app/                  one folder per page: home, trip, explore, explore/trending, login, reset-password
    app/manifest.ts       lets Windows, Mac and Android install the website as an app
    components/home/      top menu, search card, home page panels
    components/trip/      planner: start cards, day plan, map, side panel, sections
    components/explore/   India map, place details
    components/login/     login page parts
    lib/                  talks to backend (api.ts), login (supabase.ts), saved trips and places
  mobile/src/
    app/(tabs)/           bottom tabs: Plan, Explore, My trips
    app/result.tsx        a planned trip: day plan, map, budget, sights, stays, fuel, safety
    app/places.tsx        all destinations with filters
    app/place/[name].tsx  one destination
    app/login.tsx         app login
    components/           form, cards, India map; components/trip/ for the result
    lib/                  talks to backend (api.ts), login, saved lists, pictures
  api/src/
    server.ts             starts the server
    app.ts                list of every endpoint
    routes/               one file per feature: plan, places, trips
    providers/            one file per outside service, with a backup place search and a disk cache
packages/core/src/
    api.ts                what requests and responses look like
    engine/               timing (drive), itinerary (plan), budget, loading places
    data/                 destinations, guides, rules, states, map, icons, form choices, trip texts
    validate.ts           checks every trip request
supabase/migrations/      database tables and access rules
scripts/                  start everything (dev.mjs), data loading (seed.mjs)
docs/                     this file, roadmap, outside services
```

Files ending in `.web.tsx` in the app are browser versions of a phone part. They are used only to test the app in a browser.

## How long a drive takes

The route service assumes empty roads. `engine/drive.ts` multiplies its time by 1.35 for a car (more for bikes and buses) and adds up to 1.8 times more for roads that wind. The numbers come from comparing 15 routes with commonly quoted driving times, so they are estimates. Bengaluru to Ooty comes out at about 6.6 hours of driving.

## Endpoints

| Method and path | Does | Needs login |
|---|---|---|
| `GET /health` | Is the server up | No |
| `POST /api/plan` | Three trip plans | No |
| `POST /api/places` | Fuel, food, stays, hospitals along a route | No |
| `GET /api/trips` | My saved trips | Yes |
| `POST /api/trips` | Save a trip | Yes |
| `DELETE /api/trips/:id` | Delete a trip | Yes |

## How login works

The website and the app each have their own login screen. Both use the same Supabase accounts, so one person can sign in on either and see the same trips.

```mermaid
sequenceDiagram
  participant U as Website or app
  participant S as Supabase
  participant A as Backend
  U->>S: email and password
  S-->>U: login token
  U->>A: save trip, with token
  A->>S: is this token valid?
  A->>S: store trip as this user
  A-->>U: saved
```

The website keeps its session in the browser; the app keeps its session on the phone. Signing out of one does not sign out the other.

## Where does new code go?

| You are adding | Put it in |
|---|---|
| A rule about timing, stops or cost | `packages/core/src/engine` |
| A destination, travel rule or activity | `packages/core/src/data` (later: the database) |
| A new endpoint | a file in `apps/api/src/routes`, then list it in `app.ts` |
| A new outside service | a file in `apps/api/src/providers` |
| An icon, label, colour or text used by both website and app | `packages/core/src/data` (`icons.ts`, `tripView.ts`, `tripForm.ts`, `explore.ts`) |
| A website screen | `apps/web/src/app` |
| An app screen | `apps/mobile/src/app` |

## Rules

1. Screens never call route or place services. Only the backend does. The one exception is today's weather on cards (`data/home.ts`), which is asked for directly and kept for an hour.
2. Trip logic, and wording that both show, live in `packages/core`, never in a screen or endpoint.
3. The website and app never hold the service role key.
4. The database itself limits each user to their own trips (row level security).
5. Unknown is stored as empty, never as zero. Estimates are labelled.

## Choices

| Choice | Why | Revisit when |
|---|---|---|
| Separate Node backend (Hono) | One language across all parts; web and app share one server | Heavy data work needs Python |
| Supabase | Database, location search and login in one | Cost or limits bite |
| Mobile installs separately | The app and website need their own React versions | - |
| No AI in the planner | Results are predictable and testable | AI is added to explain plans |
