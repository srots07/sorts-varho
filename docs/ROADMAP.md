# Steps to finish

Do them in order. "You" needs an account, money or a person; "Code" is what gets built.

## Website

Built: home, trip planner, Explore India, Trending destinations, login, password reset, saved trips, install as a Windows app.

| # | Step | You | Code | Done when |
|---|---|---|---|---|
| 1 | Database | `.env.local` and `apps/mobile/.env`; run `0001_init.sql` in the SQL editor | `npm run seed`, read destinations from the database | Data shows from Supabase |
| 2 | Own map data | Download India extract from Geofabrik | Import job for fuel, EV, food, stays, hospitals, police; nearby-route query | Stops load on 10 test routes |
| 3 | Finish accounts (email login and saved trips are built) | Turn on Google sign-in | Google button, password reset, profile, vehicle, delete account | Trip opens on a second device |
| 4 | Editing a plan | - | Remove, add and reorder stops; budget updates | Edits survive reload |
| 5 | Admin page | Name who checks data | Edit places, prices, rules, bus links; bulk CSV; user reports | New destination added without code |
| 6 | Content | Research and verify, South India first | Destination pages for search engines | Each has 10 places, 5 foods, rules, month ratings |
| 7 | Safety | Confirm every rule officially | Trip sharing, driving-hours check, weather warnings | No rule marked "not verified" |
| 8 | Licensed services | Pick map, route and weather plans; set spend limits | Swap providers; per-user rate limits | No public demo server used; borders correct |
| 9 | Launch | Domain, hosting, privacy policy | Deploy, error tracking, backups, test 50 routes | Site is public |

## Mobile app

Built: the same planner, map, budget, sights, stays, fuel, transport, safety, adventure, explore and saved trips as the website.

| # | Step | You | Code | Done when |
|---|---|---|---|---|
| 10 | Real phone test | Try every screen on an Android phone and an iPhone | Fix what comes up; PDF export | Every screen used on both |
| 11 | Trip companion | - | Map, next stop, open navigation, call 112, saved trips offline | Works with no signal |
| 12 | Alerts | Firebase project | Start-time and forest-gate reminders | Alert arrives on a real phone |
| 13 | Store release | Apple and Google developer accounts (paid) | Icons, store listing, builds | Approved in both stores |

## After launch

Hotel and bus partner bookings, group expense splitting, Hindi and Kannada, AI helper, payments.

API accounts for each step are listed in [API-STEPS.md](API-STEPS.md).
