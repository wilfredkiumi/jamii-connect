export const dynamic = 'force-dynamic';

import { after, NextResponse } from 'next/server';
import { z } from 'zod';
import { getAuthenticatedUser } from '@/lib/auth/verify-token';
import { isUuid } from '@/lib/db';
import { createLead, getApprovedBusiness, getBusiness, leadsSentToday, LEADS_PER_MEMBER_PER_DAY } from '@/lib/db/business';
import { notify } from '@/lib/notifications';
import { sendEmail } from '@/lib/email/send';
import { appBase, businessLeadEmail } from '@/lib/email/templates';

const schema = z.object({
  message: z.string().trim().min(10).max(1000),
  share_phone: z.boolean().optional(),
});

/**
 * "Request info": the member sends a message, and chooses to share their email
 * (and phone, if verified) with the business. Nothing else is passed on.
 */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthenticatedUser();
  if (!auth) return NextResponse.json({ error: 'Sign in to contact this business.' }, { status: 401 });
  const { id } = await params;
  if (!isUuid(id)) return NextResponse.json({ error: 'Not found' }, { status: 404 });
  if (id === auth.profile.id) return NextResponse.json({ error: 'That’s your own business.' }, { status: 400 });

  const business = await getApprovedBusiness(id);
  if (!business) return NextResponse.json({ error: 'Not found' }, { status: 404 });

  const parsed = schema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: 'Write a short message (at least 10 characters).' }, { status: 400 });
  if ((await leadsSentToday(auth.profile.id)) >= LEADS_PER_MEMBER_PER_DAY) {
    return NextResponse.json({ error: 'You’ve sent a lot of enquiries today. Try again tomorrow.' }, { status: 429 });
  }

  const phone = parsed.data.share_phone && auth.profile.phone_verified_at ? auth.profile.phone_number ?? null : null;
  const lead = await createLead({
    business_id: id,
    member_id: auth.profile.id,
    message: parsed.data.message,
    contact_email: auth.profile.email,
    contact_phone: phone,
  });

  const who = auth.profile.full_name || 'A Join Jamii member';
  after(async () => {
    await notify(id, {
      category: 'system',
      type: 'business_lead',
      actorId: auth.profile.id,
      title: `New enquiry from ${who}`,
      body: parsed.data.message.slice(0, 120),
      url: '/business',
    });
    const full = await getBusiness(id);
    if (full) {
      await sendEmail({
        to: full.work_email,
        replyTo: auth.profile.email,
        ...businessLeadEmail({
          companyName: business.company_name,
          memberName: who,
          message: parsed.data.message,
          contactEmail: auth.profile.email,
          contactPhone: phone,
          leadsUrl: `${appBase()}/business`,
        }),
      });
    }
  });
  return NextResponse.json({ ok: true, id: lead.id }, { status: 201 });
}
