# Cognito Post Confirmation trigger

Runs when a member confirms their sign-up code on the Jamii pool (`jamii-connect-users-prod`, eu-west-1_RpvflTstI).

1. POSTs to `${APP_URL}/api/hooks/cognito` with the shared secret, so the member's `profiles` row exists before their first sign-in.
2. Sends the branded welcome email through SES when `WELCOME_EMAIL_ENABLED=true`.

It never throws, so a failure never blocks a sign-up. The app still creates the profile on first sign-in if the hook fails.

## Environment

| Variable | Value |
| --- | --- |
| `APP_URL` | `https://joinjamii.com` |
| `COGNITO_HOOK_SECRET` | Same value as the Vercel env var of the same name (64 hex chars) |
| `FROM_EMAIL` | `Join Jamii <hello@joinjamii.com>` (domain verified in SES eu-west-1) |
| `REPLY_TO` | Optional |
| `WELCOME_EMAIL_ENABLED` | `true` once SES has production access |

## Deploy

Runtime nodejs20.x, handler `index.handler`, timeout 5s. The execution role needs `AWSLambdaBasicExecutionRole` and `ses:SendEmail` on the joinjamii.com identity. Zip `index.mjs` and `welcome-email.mjs` (the AWS SDK v3 is in the runtime), then attach with
`aws cognito-idp update-user-pool --lambda-config PostConfirmation=<arn>` and grant Cognito `lambda:InvokeFunction`.

Note: `update-user-pool` resets any setting you don't pass, so start from `describe-user-pool` and resend the existing config.

Preview the email: `node -e "import('./welcome-email.mjs').then(m=>process.stdout.write(m.welcomeEmail({firstName:'Amara',appUrl:'https://joinjamii.com'}).html))" > /tmp/welcome.html`
