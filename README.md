# Jamii Connect

A community platform for the African and Caribbean diaspora across the UK, US, Europe and beyond: member directory, jobs, events, services, posts and forums.

## Tech stack

- **Framework:** Next.js 15 (App Router) + TypeScript, Tailwind CSS, shadcn/ui
- **Auth:** AWS Cognito via Amplify (`aws-amplify`, `@aws-amplify/adapter-nextjs`)
- **Database:** PostgreSQL (Neon in production) via `pg`
- **Payments:** Stripe Checkout + webhook (featured listings; event ticket sales are switched off)
- **Validation:** zod schemas in `src/lib/validation/schemas.ts`
- **Tests:** vitest (`npm test`); CI in `.github/workflows/ci.yml`

The `infrastructure/` CDK stack (DynamoDB and Lambda) is an earlier design and is **not used** by the app.

## Setup

```bash
npm install
cp .env.example .env.local   # or create .env.local with the variables below
npm run dev
```

### Environment variables

| Variable | Purpose |
| --- | --- |
| `DATABASE_URL` | Postgres connection string (Neon pooled URL in production) |
| `NEXT_PUBLIC_AWS_REGION` | Cognito region (use a UK/EU region, e.g. `eu-west-2`) |
| `NEXT_PUBLIC_USER_POOL_ID` | Cognito user pool |
| `NEXT_PUBLIC_USER_POOL_CLIENT_ID` | Cognito app client |
| `NEXT_PUBLIC_IDENTITY_POOL_ID` | Cognito identity pool |
| `STRIPE_SECRET_KEY` | Stripe secret key |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for `/api/stripe/webhook` |
| `NEXT_PUBLIC_LEGAL_NAME`, `NEXT_PUBLIC_LEGAL_COMPANY_NUMBER`, `NEXT_PUBLIC_LEGAL_ADDRESS`, `NEXT_PUBLIC_LEGAL_ICO_NUMBER` | Data controller details shown in the Privacy Policy |
| `NEXT_PUBLIC_PAID_TICKETS` | Leave unset. Set to `true` only once organiser payouts (Stripe Connect) exist |

### Database

Run `database/schema.sql` once, then every file in `database/migrations/` in order (`001` … `010`). Migrations are idempotent.

To make someone a moderator:

```sql
UPDATE profiles SET is_admin = TRUE WHERE email = 'moderator@example.com';
```

Moderators get the report queue at `/admin/reports` and the contact-form inbox at `/admin/messages`, and can delete any post, listing or forum message.

### Stripe

Point a webhook at `https://<your-domain>/api/stripe/webhook` with these events:

- `checkout.session.completed`
- `checkout.session.expired`
- `checkout.session.async_payment_failed`
- `charge.refunded` (full refunds end the featured placement)

For local testing: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Development server |
| `npm run build` | Production build |
| `npm run type-check` | TypeScript |
| `npm run lint` | ESLint |
| `npm test` | Unit tests |

## Privacy and safety features

- Member directory is signed-in only, returns public fields only, and hides private profiles.
- All member input is validated server-side (`src/lib/validation/schemas.ts`).
- Signup records acceptance of the Terms and minimum age (`profiles.terms_accepted_at`, `terms_version`).
- Members can download their data and delete their account (Profile → Settings → Your Data).
- Report buttons on posts, jobs, events and forum messages feed the moderation queue.

## Before going live

- Set the `NEXT_PUBLIC_LEGAL_*` variables (company name, number, address, ICO registration number) and redeploy.
- Have the Privacy Policy and Terms reviewed.
- Make sure Cognito and Neon are in UK/EU regions, or update the "International transfers" section.
- Customise the Cognito verification and password-reset emails.
