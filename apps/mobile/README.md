# Join Jamii mobile app

Expo (React Native) app for iOS and Android. It shares the data model, Zod
schemas and API client with the website through `packages/`, talks to the same
API at joinjamii.com, and signs members in against the same Cognito pool, so
one account works everywhere.

## What's in v1

Five tabs along the bottom: **Home** (feed and new post with photos), **Events**,
**Work** (jobs and services), **Connections** (requests, your connections,
member search) and **Me** (profile, photo, edit profile, my listings with
promoted status, your invite link, sign out, delete account). Detail pages for events, jobs,
services and members, with Report on each.

Promotions are bought on joinjamii.com only. The app shows what's promoted and
never sells it.

## Before the first build

1. **Mobile Cognito app client.** Done 19 Dec 2026: `jamii-mobile`
   (`5lenr2q0232d0lu4r3aqi29v8o`) in the `jamii-connect-users-prod` pool, no
   secret, SRP and refresh auth. It's set in `eas.json` and as the default in
   `src/lib/config.ts`, and in Vercel as `MOBILE_USER_POOL_CLIENT_ID` so the
   API accepts its tokens.
2. **EAS project.** Done 20 Dec 2026: `@vumicentral/join-jamii`. The project ID
   is set in `app.config.ts`.
3. **Push notifications.** Run the `database/migrations/009_push_devices.sql`
   migration before deploying. The first `eas build` for iOS offers to create
   the Apple push key; say yes. Android needs a Firebase project's
   `google-services.json` uploaded with `eas credentials`. Pushes only arrive on
   real phones, not the simulator.
4. **Store accounts.** The app publishes on the Africa Digital Media Studios
   Apple and Google accounts used for Vumi Central. Bundle ID and package:
   `com.joinjamii.app`.

## Run it

```bash
npm install                 # from the repo root
cp apps/mobile/.env.example apps/mobile/.env.local   # then fill in the client ID
npx eas-cli build --profile development --platform ios   # once, installs a dev build
npm run mobile              # starts Metro; open the dev build on your phone
```

Amplify's native module means the app runs in a development build, not Expo Go.

`npm run web -w @jamii/mobile` renders the screens in a browser, which is
handy for layout checks.

## Release

- `eas build --profile preview` makes an internal build for testers.
- `eas build --profile production` then `eas submit` sends it to TestFlight and Google Play.
- `eas update --channel production` ships JavaScript-only fixes without store review.

## Error reporting (Sentry)

Release builds report to the `jamii-mobile` Sentry project; development never
does. Set `EXPO_PUBLIC_SENTRY_DSN` to blank to turn it off. It needs a new
native build. To get readable stack traces, add
`SENTRY_AUTH_TOKEN` as an EAS secret; without it, the build skips the upload.
