# Post-confirmation trigger

Cognito runs this when a member verifies their email. It creates their
`profiles` row and sends the welcome email. If it fails, the app creates the
profile at first login instead.

Not part of the CDK stack, which still targets the old DynamoDB design.

| Setting | Value |
| --- | --- |
| Runtime, handler | `nodejs22.x`, `index.handler` |
| Region, timeout | `eu-west-1`, 5 seconds (Cognito's limit) |
| `DATABASE_URL_PARAM` | Name of the SSM SecureString holding the pooled Neon URL |
| `EMAIL_FROM` | `Jamii <hello@joinjamii.com>` (the domain must be verified in SES) |

The role needs `ssm:GetParameter` on that parameter, `ses:SendEmail` on the
domain identity, and basic Lambda logging. Cognito needs permission to invoke it.

Run `npm install && npm test` to test. `TERMS_VERSION` must match
`src/lib/db/profiles.ts`.
