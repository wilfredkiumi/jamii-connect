# Trust and safety: keeping Join Jamii for the diaspora

New members start **limited** and unlock with phone verification plus a vouch,
connections or time. Everyone who joined before migration 013 is grandfathered.

## What a limited member can and can't do

| Can | Can't (until trusted) |
| --- | --- |
| Browse, search, edit their profile, RSVP | Post, start or reply to topics in other forums |
| Start and reply to topics in Introductions (not if they live in a home country or need a vouch) | |
| Send up to 10 connection requests a day, without a note | Post jobs, list services, create events |
| Join through invites | Send email invites, add notes to connection requests, vouch for others |

Everyone is capped at 50 connection requests a day.

**Listings need a diaspora number.** Posting jobs, listing services and creating
events also needs a verified mobile from outside `HOME_COUNTRIES`, even after a
vouch, so people back home can't sell to the diaspora. Admins and grandfathered
members are exempt. Until SMS is switched on, new members can't list at all.

## How a member becomes trusted (`src/lib/trust/rules.ts`)

- An admin, or a member grandfathered by migration 013 (`trusted_at`), is always trusted.
- Otherwise they must say which country they live in now, and it must not be a
  home country. Members living in, say, Uganda can browse and connect but never
  post or list, even with a vouch. Sign-up asks for it (required) and warns them.
- They also need a verified mobile (when `PHONE_VERIFICATION_ENABLED=true`) **and** one of:
  - a vouch from a trusted member (the Vouch button on their profile, or joining through a trusted member's invite within 2 days of signing up),
  - 3 accepted connections with members who joined over 7 days ago,
  - 7 days since joining.
- Members flagged `needs_vouch` (signed up from a home-country IP, or verified a home-country number) can only unlock with a vouch.
- Members can give 10 vouches a week (invites included); admins have no limit.

## Phone verification

`/verify-phone` texts a 6-digit code (10 minutes, 5 tries, 3 codes per 15 minutes,
5 per number a day). Only a hash of the code is stored. One account per number
(unique index). VoIP, UK 070 personal numbers, landlines, toll-free and premium
numbers are refused by number range (`libphonenumber-js`).

## Home countries

`GEO_POLICY` decides what happens with sign-ups from `HOME_COUNTRIES` (default:
every African and Caribbean country):

- `flag` (default): they get in, but need a vouch.
- `block`: `/signup` redirects to `/not-available` unless the visitor came through
  an invite link (`?ref=`), and home-country numbers are refused at `/verify-phone`.
  Existing members can still sign in from anywhere.
- `off`: no country check.

The IP check uses Vercel's `x-vercel-ip-country`, so a VPN gets round it. The
phone check doesn't, which is why both are used.

## Environment variables

| Variable | Value |
| --- | --- |
| `PHONE_VERIFICATION_ENABLED` | `true` to require a verified phone for new members. Switch on only once SMS works. |
| `SMS_ENABLED` | `true` to send SMS |
| `SMS_ROLE_ARN` | Role Vercel assumes for SMS (falls back to `EMAIL_ROLE_ARN`) |
| `SMS_REGION` | Default `eu-west-2` |
| `SMS_ORIGINATION_IDENTITY` | Optional sender ID (e.g. `JoinJamii`), phone number or pool ARN |
| `SMS_CONFIGURATION_SET`, `SMS_MAX_PRICE` | Optional |
| `GEO_POLICY` | `flag` (default), `block` or `off` |
| `HOME_COUNTRIES` | Optional comma-separated ISO codes, replacing the default list |

## AWS setup (account 156916772975)

1. AWS End User Messaging SMS in `eu-west-2`: request production access (the
   account starts in the SMS sandbox) and raise the monthly spend limit.
2. UK: an alphanumeric sender ID such as `JoinJamii` works. US and Canada need a
   registered toll-free number or 10DLC before texts are delivered there.
3. Add `sms-voice:SendTextMessage` to the role Vercel uses
   (`jamii-connect-vercel-ai`, inline policy `jamii-ai-email`).
4. Set the variables above on staging first, test, then production.

## Rollout order

1. Run migration 013 on staging and production Neon before deploying.
2. Deploy with `PHONE_VERIFICATION_ENABLED` unset: limits, vouching and the
   home-country flag work without SMS.
3. Once SMS sends on staging, set `SMS_ENABLED=true` and
   `PHONE_VERIFICATION_ENABLED=true` in production.
