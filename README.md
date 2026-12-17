# Simple Trains

Pick where you are and where you're going. The app tells you which train to take and from which platform.

It ranks direct trains by when they **arrive**, not when they leave, so a later fast train beats an earlier stopper. Trains that have already left or are cancelled never show up.

<img src="docs/screenshot.png" width="320" alt="App screenshot">

## Layout

- `app/`: Expo (React Native) app, one screen.
- `worker/`: Cloudflare Worker. `GET /journeys?from=SVG&to=FPK` reads the National Rail live departure board (Darwin) and returns ranked journeys.

## Run it

```bash
cd worker && npm install && npm run dev     # API on http://localhost:8787
cd app && npm install && npx expo start     # scan the QR code with Expo Go
```

Without a Darwin key the Worker serves demo trains, and the app says so at the bottom of the screen.

On a real phone, `localhost` is the phone itself. Point the app at your computer or the deployed Worker by creating `app/.env`:

```
EXPO_PUBLIC_API_URL=https://simple-trains.<your-subdomain>.workers.dev
```

## Live data

1. Register at [Rail Data Marketplace](https://raildata.org.uk) and subscribe to **Live Departure Board**.
2. Check the product's base URL matches `DARWIN_BASE_URL` in `worker/wrangler.jsonc`.
3. `cd worker && npx wrangler secret put DARWIN_API_KEY` (for local dev, put `DARWIN_API_KEY=...` in `worker/.dev.vars`).
4. `npm run deploy`

## Spam protection

All of this happens at Cloudflare, before anything reaches the marketplace:

- **Cache**: one Darwin call per station pair per 15 seconds, shared by everyone.
- **Per-client bucket**: 30 requests a minute per IP, then `429`.
- **Darwin bucket**: at most 120 uncached calls a minute in total, then `429`.

Buckets are counted per Cloudflare location. Tune them in `worker/wrangler.jsonc`.

## Limits

- Direct trains only, no changes.
- Looks 2 hours ahead, at most 10 trains.

## Checks

```bash
cd worker && npm test && npm run typecheck
cd app && npx tsc --noEmit
```

## Credits

Station list from [uk-railway-stations](https://github.com/davwheat/uk-railway-stations) (ODbL).
