# Simple Trains handover · 17 December 2026

The next goal is an iPhone release. The live API works. We tested the app in a browser. This session did not create an Apple app record, build for iOS or submit anything to Apple.

## Resume on another machine

Use the latest `main` from [GitHub](https://github.com/NikhilVerma/simple-trains). The earlier commit `2a91e13` predates favourites and the Home and Clear buttons.

Run these commands from the project root in a fresh copy. The public Worker URL is enough to use live trains.

```sh
cd app
npm ci
printf '%s\n' 'EXPO_PUBLIC_API_URL=https://simple-trains.nikhilv.workers.dev' > .env.local
npm run web -- --localhost --port 8097
```

Open [the local app](http://localhost:8097). Set the same public URL in the Expo Application Services (EAS) production environment before building. Git ignores `app/.env.local` and the app falls back to localhost without the variable. See `api.ts:5`, `app/.gitignore:34`.

## Decisions still with Nikhil

These are proposals. Confirm them before registering an identifier or creating store records.

The proposed name is **Simple Trains** with `com.zapexlab.simpletrains` as the bundle ID. Start with a free UK release for iPhone.

Portmanteau lists `ZAPEXAPP SOLUTIONS (OPC) PRIVATE LIMITED` in its copyright notice. Confirm the same publisher for Simple Trains. Confirm Expo organisation `zapex-lab` and Apple team `2YWQJ662HQ`.

Use support@zapexlab.com and new Simple Trains pages on zapexlab.com. Let Nikhil try TestFlight before a public release.

The current [app.json:9–12](app/app.json#L9) enables iPad and uses the placeholder `com.nikhilverma.simpletrains`. Check name and identifier availability. Neither has been confirmed.

## Access and release work

1. Run `npx eas-cli whoami` in `app/`. This Mac reported “Not logged in”. Nikhil can run `npx eas-cli login` and confirm access to the organisation. The active developer directory here pointed to Command Line Tools. Check Xcode and simulator availability on the build machine.

2. Ask Nikhil to locate the App Store Connect private key on the release machine. The path in Portmanteau's `eas.json:24` was missing here. Verify access to the new app. Keep the .p8 file outside Git and chat.

3. Check the subscribed [Live Departure Board licence](https://raildata.org.uk/dataProduct/P-d81d6eaf-8060-4467-a339-1c833e50cbbe/termsAndConditions) for redistribution, attribution and quotas. We could not verify the subscription terms. Check the public API and rate limits against those terms before launch.

4. Set up a separate EAS project and [App Store Connect record](https://developer.apple.com/help/app-store-connect/create-an-app-record/add-a-new-app). Configure signing, build numbers, production API URL and submission for Simple Trains. Keep Portmanteau's app and project IDs out of this project.

5. Replace the template icon and prepare a splash screen. Write the store listing, support page and privacy policy. Link the policy in the app and store listing. Check [Apple's review guidelines](https://developer.apple.com/app-store/review/guidelines/). Review Cloudflare and Darwin data handling before answering privacy questions. The Worker reads the client IP for rate limiting and sends station codes to Darwin. See `index.ts:46–76`.

6. Test a native build on an iPhone. Check safe areas, picker keyboard, pull to refresh, favourites after restart, live delays, missing platforms and recovery after network loss. Capture native screenshots. Verify the production build returns live trains before sending it to TestFlight.

### Portmanteau references

Nikhil identified `/Volumes/code/portmanteau` as his published app. Its files are references only and live outside this repo.


- `app.config.ts:17,25–31,67` gives the Expo owner, device support and app-specific settings.

- `eas.json:1–29` has build profiles, remote versioning, auto-increment and submission settings. Lines 22–26 mix app-specific values with team credentials.

- `store.config.json:5,26–33`, `STORE.md`, `legal/PRIVACY.md:58` and `legal/TERMS.md` give the publisher, site, support address and copy structure. Write fresh train-specific disclosures.

- `scripts/make-store-shots.sh:1–19` shows how screenshots were framed. Adapt its fonts, colours and captions. Check current screenshot sizes before export.

## What works


- Nikhil requested separate home and results views after trying the original single screen. Home keeps the last stations and lists favourites. Find trains or tap a favourite to open results. Home keeps the search. Clear resets both stations and preserves favourites. See `App.tsx:26–68`, `RoutePicker.tsx:58–80`.

- The star saves a directional station pair on the device. Reverse journeys are separate. The last search and favourites use separate storage keys. See `useRoutes.ts:23–43`. The landing illustration is `app/assets/viaduct.png`.

- Results refresh every 30 seconds and when the app becomes active. See `useJourneys.ts:6,40–42`. Darwin supplies departure and arrival estimates. Unknown delays fall back to scheduled times with a warning flag. See `darwin.ts:32–40,51–76`. Direct trains only, up to ten in two hours. See `darwin.ts:90`.

## Live Worker

[Stevenage to Finsbury Park](https://simple-trains.nikhilv.workers.dev/journeys?from=SVG&to=FPK) returned live data with `demo: false`. Repeated requests returned a cache hit. The earlier handover's claims that Darwin and deployment were untested are obsolete.


- Nikhil wants the new Cloudflare `cf` CLI. Check `cf whoami`. The deployed Worker is `simple-trains`, version `956c7a23-b0ae-4031-8ee1-e547682e410d` at deployment. We ran `cf migrate` in a temporary copy of the Worker, checked `cf deploy --dry-run` and published with `cf deploy --secrets-file` using a file containing only `DARWIN_API_KEY`. The repo still has the original [Worker config](worker/wrangler.jsonc#L3). Repeat the temporary migration for a redeploy or agree on a permanent migration first.

- Cloudflare stores the Darwin consumer key as a Worker secret. Git ignores the local copy in `worker/.dev.vars`. Never put it in the app. Without the key the local Worker serves demo data. See `index.ts:52–60`.

- The public endpoint checks the IP limit, then a 15-second station-pair cache, then the Darwin limit. Keep this order. Limits are 30 requests per minute per IP and 120 upstream calls per minute per Cloudflare location. See `index.ts:15,46–76`, `wrangler.jsonc:10–15`. We did not test exhausting the upstream limit.

## Checks

We picked stations and saved both directions in the browser. We opened favourites and tested Home and Clear. Saved routes survived a reload. Seven Worker tests, both typechecks and all 20 Expo Doctor checks passed. Expo lint passed in a temporary copy with generated lint configuration.

```sh
(cd worker && npm ci && npm test && npm run typecheck)
(cd app && npx tsc --noEmit && npx expo-doctor)
```

Earlier ideas outside release scope include choosing the origin by location, a widget or Live Activity, and journeys with one change.
