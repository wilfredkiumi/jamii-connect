export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { getBusiness, saveApplication } from '@/lib/db/business';
import { checkWorkEmail, TOPIC_IDS } from '@/lib/business/config';

const schema = z.object({
  company_name: z.string().trim().min(2).max(120),
  registration_number: z.string().trim().max(60).optional().nullable(),
  registration_country: z.string().trim().max(60).optional().nullable(),
  website: z.string().trim().min(4).max(200),
  work_email: z.string().trim().email().max(254),
  category: z.enum(TOPIC_IDS),
  description: z.string().trim().max(1000).optional().nullable(),
  contact_name: z.string().trim().max(80).optional().nullable(),
});

const EMAIL_ERRORS = {
  bad_website: 'Enter your company’s website, e.g. equitybank.co.ke.',
  free_email: 'Use your work email on your company’s own domain. Gmail, Outlook and other free addresses can’t be used.',
  domain_mismatch: 'Your work email must be on the same domain as your website.',
} as const;

/** The signed-in member's business application, if any. */
export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  return NextResponse.json({ business: await getBusiness(auth.profile.id) });
}

/** Create or edit the application (back to draft; a new email needs verifying again). */
export async function PUT(request: Request) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json({ error: 'Please fill in the company name, website, work email and category.' }, { status: 400 });
  }
  const d = parsed.data;
  const email = checkWorkEmail(d.work_email, d.website);
  if (!email.ok) return NextResponse.json({ error: EMAIL_ERRORS[email.reason], reason: email.reason }, { status: 400 });

  const result = await saveApplication(auth.profile.id, { ...d, domain: email.domain });
  if (!result.ok) {
    const error =
      result.reason === 'locked'
        ? 'Your application is with our team or already approved, so it can’t be edited. Contact us to change it.'
        : 'Another account already represents that company. Contact us if you need access.';
    return NextResponse.json({ error, reason: result.reason }, { status: 409 });
  }
  return NextResponse.json({ business: result.business });
}
