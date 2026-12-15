export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';

export async function POST(request: Request) {
  try {
    const data = await request.json();

    if (!data?.message || !data?.email) {
      return NextResponse.json(
        { error: 'Name, email, and message are required.' },
        { status: 400 }
      );
    }

    // For now, log the contact submission. Replace with email/CRM integration
    // (e.g. Resend, Postmark, or a CRM webhook) before launch.
    console.log('[contact] submission:', {
      name: data.name,
      email: data.email,
      subject: data.subject,
      message: data.message,
      at: new Date().toISOString(),
    });

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Failed to submit message.' }, { status: 500 });
  }
}
