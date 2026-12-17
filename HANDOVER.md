# Handover

Written 2026-12-17 by a cloud agent session, for whoever picks this up on Nikhil's machine.

## Where the code is

Everything is on branch `claude/determined-galileo-u6cxr9`. `main` only has the LICENSE. Nothing has been merged and no pull request is open; ask Nikhil whether to merge to `main` or open one.

## What exists

- **Worker** (`worker/`): `GET /journeys?from=&to=` calls Darwin `GetDepBoardWithDetails` filtered to the destination, drops departed and cancelled trains, ranks by live arrival, and flags trains that get overtaken. With no `DARWIN_API_KEY` it serves demo trains with `demo: true`.
- **Spam protection** in the Worker: 15 second cache per station pair, 30 requests a minute per IP, 120 uncached Darwin calls a minute in total.
- **App** (`app/`): one screen. From and To pickers (saved on the device), a swap button, one "take this train" card with platform, then "if you miss it" and "slower, skip these" lists. Refreshes every 30 seconds and when the app comes to the foreground.

## What was verified

- Worker unit tests (7) and typecheck pass.
- App typecheck passes and `expo-doctor` reports no issues.
- The app was exported as a web build and driven in a headless browser against the local Worker: picking stations, results, and the saved route surviving a reload.
- Against a fake Darwin server: 46 same-pair requests caused 1 upstream call, and the per-IP limiter cut in at 30.

## What was not verified

- **Real Darwin.** No API key existed. The base URL in `worker/wrangler.jsonc`, the `x-apikey` header, the query params and the response field names in `worker/src/darwin.ts` were written from memory. Check all of them against the Rail Data Marketplace docs for the product Nikhil subscribes to, and against a real response.
- **A real device.** The app has never run on iOS or Android, only as web. Check safe areas, the station picker modal with the keyboard open, and pull to refresh.
- **Deployment.** The Worker has never been deployed. The `ratelimits` bindings and the Cache API were only exercised in `wrangler dev`.
- The 120 a minute Darwin limiter was never triggered in a test.

## Next steps, in order

1. Nikhil registers at Rail Data Marketplace and subscribes to Live Departure Board.
2. Put the key in `worker/.dev.vars` as `DARWIN_API_KEY=...`, run `npm run dev`, and compare a real response with `DarwinBoard` in `worker/src/darwin.ts`. Fix any mismatch and add a test using a trimmed real response.
3. Deploy: `npx wrangler login`, `npx wrangler secret put DARWIN_API_KEY`, `npm run deploy`. Confirm caching works on the deployed URL (second request within 15 seconds should not reach Darwin).
4. Create `app/.env` with `EXPO_PUBLIC_API_URL=<deployed worker URL>` and run on a phone with Expo Go.
5. Check the marketplace plan's quota against the limiter numbers in `worker/wrangler.jsonc`.

## Known limits and open decisions

- Direct trains only. Journeys needing a change are not found.
- The board covers 2 hours and at most 10 trains.
- Rate limits and cache are per Cloudflare location, not global. A truly global cap on Darwin calls would need a Durable Object. Nikhil has not asked for it.
- The API is open to anyone who finds the URL; only the rate limits protect it.
- App icons and splash are Expo template defaults.
- Bundle ID `com.nikhilverma.simpletrains` in `app/app.json` is a placeholder Nikhil hasn't confirmed.
- A real install beyond Expo Go needs EAS Build, and on iOS an Apple Developer account.

## Ideas discussed, not started

- Use location to pick which of the two saved stations is "From".
- Home screen widget or Live Activity showing platform and minutes to departure.
- One-change journeys.
