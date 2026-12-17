# Simple Trains

An app that answers one question: to get from station A to station B soonest, which train do I take and from which platform. UK rail only. Read `HANDOVER.md` for current status and next steps.

## Product rules

- Keep it extremely simple. One screen, one answer. Push back on features that add a second screen or a setting.
- Rank by live **arrival** at B, never by departure. A later fast train beats an earlier stopper.
- Never show a train the user can't catch: departed, cancelled, or not calling at B.
- The platform is as important as the time. Show "TBC" when Darwin hasn't published it.

## Layout

- `app/`: Expo (React Native, TypeScript). Single screen in `App.tsx`, pieces in `app/src/`.
- `worker/`: Cloudflare Worker. `GET /journeys?from=SVG&to=FPK`. Source in `worker/src/`, tests in `worker/test/`.
- There is no root `package.json`. Run commands inside `app/` or `worker/`.

## Conventions

- The API contract lives in `worker/src/types.ts`. The app imports it with `import type` (see `app/src/api.ts`). Type-only imports are erased at build time, so Metro needs no monorepo config. Don't import runtime code across the two folders.
- All times on the wire are epoch milliseconds. Darwin's "HH:MM" UK wall-clock strings are resolved in `worker/src/journeys.ts`. The app formats in `Europe/London` regardless of phone timezone.
- Ranking and filtering are pure functions in `worker/src/journeys.ts` and `worker/src/darwin.ts`. Keep them pure and add a test for every change.
- Secrets never go in `wrangler.jsonc` or the app. The Darwin key is a Worker secret (`DARWIN_API_KEY`). `EXPO_PUBLIC_*` values ship inside the app and are public.
- Nothing may reach Darwin without passing the cache and both rate limiters in `worker/src/index.ts`.
- The app has no router on purpose. `app/AGENTS.md` (from the Expo template) says to use Expo Router; follow the rest of that file, especially checking versioned Expo docs before using Expo APIs, but only add a router if a second screen is really needed.
- Install app dependencies with `npx expo install <package>`, not `npm install <package>`.
- `app/src/stations.json` is generated from the `uk-railway-stations` npm package as `[name, crs]` pairs. Regenerate it, don't hand-edit.

## Checks before calling work done

```bash
cd worker && npm test && npm run typecheck
cd app && npx tsc --noEmit && npx expo-doctor
```
