# Business accounts

For brands that sell to the diaspora (banks, money transfer, property, travel,
insurance, education). They're welcome, clearly labelled, and paid for.

## Flow

1. The business signs up (a separate account from anyone's personal one) and opens `/business` (linked in the footer as "For business").
2. They enter their company name, website, work email, registration number and country, and category.
   - The work email must be on the website's domain or a subdomain of it.
   - Gmail, Outlook, iCloud and other free providers are refused.
   - One pending or approved business per domain.
3. A 6-digit code is emailed to the work email (15 minutes, 5 tries, 5 codes an hour).
4. They submit, and admins get an in-app notification.
5. An admin reviews it at `/admin/businesses`: approve, ask for changes (a note is required), or later suspend.

## What approval gives them

- `profiles.account_type = 'business'`: a **Business** label on their profile, posts, jobs, events and services.
- They're trusted and exempt from the diaspora-number rule for listings.
- A business panel on their profile showing the verified domain, plus **Request info**. The member chooses to share their email (and optionally their verified phone). The business gets an in-app notification and an email, and sees enquiries at `/business`. Members can send 5 enquiries a day.
- They **can't** send connection requests, and the Connect and Vouch buttons are hidden on business profiles.

Suspending removes the label and the trust.

## Sponsored emails

- Members opt in per topic in Notifications → Settings → "Offers from businesses". It's off by default, and consent time is stored.
- Admins send from `/admin/businesses` → Sponsored email: pick a topic, write the subject, body and https link, count the audience, then send.
- Emails are labelled `[Sponsored]` and show the business name. They have a one-click "Stop sponsored emails" link (List-Unsubscribe too) that clears the member's topics.
- Members' addresses never leave Join Jamii. Every send is logged in `sponsored_sends` (recipients and delivered) for billing.

## Money (not built: invoice manually for now)

These are starting points, not tested:

- Business page subscription: £49–99/month.
- Sponsored sends, priced per 1,000 recipients.
- Pay per lead from Request info.
- Featured listings (already built).

## Setup

Run `database/migrations/014_business_accounts.sql` on staging and production
before deploying. It uses the existing SES email setup (`EMAIL_ROLE_ARN`,
`FROM_EMAIL`, `EMAIL_LINK_SECRET`).
