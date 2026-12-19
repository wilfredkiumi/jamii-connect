# Join Jamii mobile app

Expo (React Native) app for iOS and Android. It shares the data model, Zod
schemas and API client with the website through `packages/`, talks to the same
API at joinjamii.com, and signs members in against the same Cognito pool, so
one account works everywhere.

## What's in v1

Five tabs along the bottom: **Home** (feed and new post with photos), **Events**,
**Work** (jobs and services), **Connections** (requests, your connections,
member search) and **Me** (profile, photo, edit profile, my listings with
promoted status, sign out, delete account). Detail pages for events, jobs,
services and members, with Report on each.

Promotions are bought on joinjamii.com only. The app shows what's promoted and
never sells it.

## Before the first build

1. **Mobile Cognito app client.** In the `jamii-connect-users-prod` pool
   (eu-west-1), add an app client called `jamii-mobile` with no client secret
   and SRP auth. Put its ID in `EXPO_PUBLIC_USER_POOL_CLIENT_ID` (EAS
   environment variable) and in Vercel as `MOBILE_USER_POOL_CLIENT_ID`, so the
   API accepts its tokens.
2. **EAS project.** `npx eas-cli init` in this folder. The app config sets the
   Expo owner to `vumicentral` (override with `EXPO_OWNER`).
3. **Store accounts.** The app publishes on the Africa Digital Media Studios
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
