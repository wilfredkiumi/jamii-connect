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

## Usage analytics (Google Analytics)

The app reports screen views to the same GA4 property as joinjamii.com, through
the `join-jamii` Firebase project. `google-services.json` and
`GoogleService-Info.plist` are public client config, so they're committed.

- Nothing is collected until a member taps **Allow**. Collection and storage are
  off by default in `firebase.json`, and the choice can be changed under **Me**.
- Screens are named by route (`members/[id]`), never by the member or listing.
- Advertising IDs are left out on both platforms.
- Development builds never report.
- `@react-native-firebase` is a native module and needs a new build on iOS and
  Android. Don't send an `eas update` to builds that lack it.
- It stays on v26 for now: v27 needs Kotlin 2.4, and React Native 0.88 ships 2.2.
  `plugins/with-firebase-start.js` fills a gap in v26 with Expo SDK 58, so ignore the
  "Skipping Firebase addition" warning during prebuild.
