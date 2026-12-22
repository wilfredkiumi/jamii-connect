# AI, invites and notifications: setup

Everything here is off until switched on, and every AI feature falls back to a
non-AI result if Bedrock is unavailable.

## 1. Database

Run `database/migrations/011_notifications.sql` on staging, then production
Neon, **before** merging. It only adds tables, so it's safe to run early.

## 2. AWS (account 156916772975)

Vercel already assumes `jamii-connect-vercel-photos` through OIDC. Either add
these statements to that role or create a second role and set `AI_ROLE_ARN` /
`EMAIL_ROLE_ARN` to it.

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "ClaudeOnBedrock",
      "Effect": "Allow",
      "Action": [
        "bedrock:InvokeModel",
        "bedrock-mantle:CreateInference"
      ],
      "Resource": "*"
    },
    {
      "Sid": "SendJamiiMail",
      "Effect": "Allow",
      "Action": ["ses:SendEmail"],
      "Resource": "arn:aws:ses:eu-west-1:156916772975:identity/joinjamii.com"
    }
  ]
}
```

Enable the Claude model in the Bedrock console for eu-west-2 if it isn't yet.
Today (Dec 2026) the account has Claude Sonnet 4.6 and Opus 4.6 on
`bedrock-runtime`, which is the default. Claude 5.x models need AWS to enable
them; then set `BEDROCK_API=mantle` and `BEDROCK_MODEL_ID=anthropic.claude-opus-5-5`.
You can narrow `Resource` to the model ARNs once they're enabled.

## 3. Vercel env vars (Production, then Preview for staging)

| Variable | Value |
| --- | --- |
| `AI_ENABLED` | `true` |
| `AI_MODERATION_ENABLED` | `true` once you've watched a few days of flags |
| `BEDROCK_REGION` | `eu-west-2` |
| `BEDROCK_API` | optional: `runtime` (default) or `mantle` |
| `BEDROCK_MODEL_ID` | optional, defaults to `anthropic.claude-sonnet-4-6` |
| `FROM_EMAIL` | `Join Jamii <hello@joinjamii.com>` |
| `SES_REGION` | `eu-west-1` |
| `EMAIL_LINK_SECRET` | `openssl rand -hex 32` |
| `CRON_SECRET` | `openssl rand -hex 32` |
| `DIGEST_ENABLED` | `true` |

## 4. Sign-up reminders

1. Run `database/migrations/015_signup_reminders.sql`.
2. Add this statement to the `EMAIL_ROLE_ARN` role:

```json
{
  "Sid": "ListUnconfirmedSignups",
  "Effect": "Allow",
  "Action": ["cognito-idp:ListUsers"],
  "Resource": "arn:aws:cognito-idp:eu-west-1:156916772975:userpool/eu-west-1_RpvflTstI"
}
```

3. Check wilfred@joinjamii.com receives mail, because replies go there.
4. Set `SIGNUP_REMINDERS_ENABLED=true` in Vercel **Production** only and redeploy.
   `FOUNDER_FROM_EMAIL` is optional.

## What each piece does

- **Sign-up reminders**: Vercel Cron hits `/api/cron/signup-reminders` at 08:30
  UTC. People still unconfirmed in Cognito get a fresh code plus a personal
  note the morning after signing up, and a last one three days later. Timing
  and limits are at the top of `src/lib/signup-reminders.ts`. The note names
  Cognito's sender address, so update it if codes move to our own domain.

- **Invites**: share links are reusable (each sign-up gets its own claimed row);
  email invites are single-use, max 20 a day per member, no links in notes.
- **Recommendations** (`/api/recommendations`, dashboard "Picked for you"): rule
  scoring in `src/lib/recommendations/score.ts`, Claude re-ranks the top 12 per
  type and writes the reasons. Cached 6 hours per member.
- **Writing helpers** (`/api/ai/bio`, `/api/ai/icebreakers`, `/api/ai/listing`):
  drafts only, 30 calls an hour per member.
- **Notifications**: stored in `notifications` for the bell and `/notifications`;
  push respects `notification_preferences.push`.
- **Digest**: Vercel Cron hits `/api/cron/digest` at 07:00 UTC. Daily members
  get it when there's something new; weekly members on Mondays.
- **Safety screen**: new posts, forum topics/replies, jobs, events and services.
  `block` returns 422; `review` publishes and files an automatic report.
