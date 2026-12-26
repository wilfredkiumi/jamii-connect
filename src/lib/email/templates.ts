// Branded transactional emails. Inline styles and tables only, because most
// mail clients strip <style> blocks. Colours match src/app/globals.css and the
// welcome email in infrastructure/cognito/post-confirmation.
const C = {
  clay: '#1C1917',
  terracotta: '#C2410C',
  gold: '#E8A317',
  forest: '#166534',
  paper: '#FBF7F0',
  stone: '#78716C',
};

export function escapeHtml(s: unknown): string {
  return String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] as string
  );
}

/**
 * A name that goes into a subject line: letters (any script), spaces,
 * hyphens and apostrophes, up to 40 characters. Anything else (links,
 * adverts, digits) is dropped so the email can't be used to send spam.
 */
export function safeName(raw: unknown): string {
  const v = String(raw ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!v || v.length > 40) return '';
  if (!/^[\p{L}\p{M}][\p{L}\p{M}' \-’.]*$/u.test(v)) return '';
  return v;
}

export function appBase(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || 'https://joinjamii.com').replace(/\/$/, '');
}

function button(href: string, label: string): string {
  return `<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 8px 0;"><tr>
    <td style="border-radius:10px;background:${C.terracotta};">
      <a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;font:600 16px Arial,sans-serif;color:#ffffff;text-decoration:none;border-radius:10px;">${escapeHtml(label)}</a>
    </td></tr></table>`;
}

function layout(opts: { title: string; preheader: string; body: string; footer: string }): string {
  const base = appBase();
  return `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(opts.title)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;">${escapeHtml(opts.preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:${C.paper};">
<tr><td align="center" style="padding:32px 16px;">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px;">
    <tr><td style="padding:0 0 24px 0;">
      <a href="${base}" style="text-decoration:none;">
        <img src="${base}/jamii-icon-512.png" width="40" height="40" alt="" style="vertical-align:middle;border-radius:10px;border:0;">
        <span style="vertical-align:middle;font:600 22px Arial,sans-serif;color:${C.stone};padding-left:8px;">join</span><span style="vertical-align:middle;font:700 22px Arial,sans-serif;color:${C.terracotta};padding-left:4px;">jamii</span>
      </a>
    </td></tr>
    <tr><td style="background:#ffffff;border-radius:16px;padding:36px 32px;border-top:4px solid ${C.terracotta};">
      ${opts.body}
    </td></tr>
    <tr><td style="padding:24px 8px 0 8px;font:13px/20px Arial,sans-serif;color:${C.stone};text-align:center;">
      Find your people, wherever you are.<br>
      ${opts.footer}<br>
      <a href="${base}/privacy" style="color:${C.stone};">Privacy</a> · <a href="${base}/contact" style="color:${C.stone};">Contact us</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

// ---------------------------------------------------------------- invite

export function inviteEmail(opts: {
  inviterName: string;
  inviteUrl: string;
  /** Optional personal message from the inviter, max 300 chars. */
  note?: string | null;
}): { subject: string; html: string; text: string } {
  const name = safeName(opts.inviterName);
  const who = name || 'A friend';
  const subject = `${who} invited you to Join Jamii`;
  const note = (opts.note || '').trim().slice(0, 300);

  const noteHtml = note
    ? `<p style="margin:0 0 24px 0;padding:16px 20px;background:${C.paper};border-left:3px solid ${C.gold};font:italic 15px/23px Georgia,serif;color:${C.clay};">“${escapeHtml(note)}”<br><span style="font:13px Arial,sans-serif;color:${C.stone};font-style:normal;">${escapeHtml(who)}</span></p>`
    : '';

  const html = layout({
    title: subject,
    preheader: `${who} wants you on Join Jamii, the home for African and Caribbean families across the diaspora.`,
    body: `
      <h1 style="margin:0 0 8px 0;font:700 26px/32px Georgia,serif;color:${C.clay};">${escapeHtml(who)} saved you a seat.</h1>
      <p style="margin:0 0 24px 0;font:italic 17px/24px Georgia,serif;color:${C.terracotta};">Family, away from home.</p>
      ${noteHtml}
      <p style="margin:0 0 16px 0;font:15px/23px Arial,sans-serif;color:${C.clay};">
        Join Jamii connects African and Caribbean families across the diaspora. Find people from home in your city, get to events, hear about jobs and swap advice with people who’ve been where you are.
      </p>
      ${button(opts.inviteUrl, 'Accept the invitation')}
      <p style="margin:16px 0 0 0;font:13px/20px Arial,sans-serif;color:${C.stone};">It’s free to join. If the button doesn’t work, paste this into your browser:<br>${escapeHtml(opts.inviteUrl)}</p>`,
    footer: `You’re receiving this because ${escapeHtml(who)} entered your address on Join Jamii. We won’t email you again unless you join.`,
  });

  const text = `${who} saved you a seat on Join Jamii.

Family, away from home.
${note ? `\n"${note}"\n- ${who}\n` : ''}
Join Jamii connects African and Caribbean families across the diaspora: people from home in your city, events, jobs and advice.

Accept the invitation: ${opts.inviteUrl}

You're receiving this because ${who} entered your address on Join Jamii. We won't email you again unless you join.`;

  return { subject, html, text };
}

// ---------------------------------------------------------------- unconfirmed sign-ups

/**
 * A personal note from the founder to someone who signed up but never entered
 * their code. Deliberately plain, with no branded layout, so it reads like the
 * one-to-one email it is and replies feel natural.
 */
export function signupReminderEmail(opts: { firstName: string; last: boolean }): {
  subject: string;
  html: string;
  text: string;
} {
  const name = safeName(opts.firstName);
  const verifyUrl = `${appBase()}/verify-email`;
  const subject = opts.last
    ? `${name ? `${name}, do` : 'Do'} you still want to join Jamii?`
    : `${name ? `${name}, you’re` : 'You’re'} one step from joining Jamii`;

  const intro = opts.last
    ? 'It’s Wilfred from Join Jamii again. Your account is still waiting for you to confirm your email address, so I’ve had one more code sent to you just now.'
    : 'I’m Wilfred, founder of Join Jamii. Thank you for signing up. Your email address still needs confirming, so I’ve had a fresh code sent to you just now.';
  const steps = [
    'Look for a separate email with your 6-digit code. Please check your junk folder too.',
    `Go to ${verifyUrl} and enter your email address and the code.`,
    'Log in with the password you chose when you signed up.',
  ];
  const expiry = 'The code lasts 24 hours. If it runs out, you can request a new one on the same page.';
  const close = opts.last
    ? 'This is the last reminder I’ll send. If something got in your way, just reply and tell me. It comes straight to me.'
    : 'You’d be one of our very first members, so if anything gets in your way, just reply to me here.';
  const notYou = 'If you didn’t sign up, you can ignore this email.';

  const p = (s: string) => `<p style="margin:0 0 16px 0;">${s}</p>`;
  const link = `<a href="${escapeHtml(verifyUrl)}" style="color:${C.terracotta};">${escapeHtml(verifyUrl)}</a>`;
  const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:24px 16px;background:#ffffff;">
<div style="max-width:560px;font:16px/25px Arial,sans-serif;color:${C.clay};">
${p(name ? `Hi ${escapeHtml(name)},` : 'Hi,')}
${p(escapeHtml(intro))}
${p('To finish joining:')}
<ol style="margin:0 0 16px 0;padding-left:24px;">${steps
    .map((s) => `<li style="margin:0 0 8px 0;">${escapeHtml(s).replace(escapeHtml(verifyUrl), link)}</li>`)
    .join('')}</ol>
${p(escapeHtml(expiry))}
${p(escapeHtml(close))}
${p('Wilfred<br>Founder, Join Jamii')}
<p style="margin:0;font-size:13px;line-height:20px;color:${C.stone};">${escapeHtml(notYou)}</p>
</div>
</body></html>`;

  const text = `${name ? `Hi ${name},` : 'Hi,'}

${intro}

To finish joining:

${steps.map((s, i) => `${i + 1}. ${s}`).join('\n')}

${expiry}

${close}

Wilfred
Founder, Join Jamii

${notYou}`;

  return { subject, html, text };
}

// ---------------------------------------------------------------- digest

export interface DigestItem {
  title: string;
  subtitle?: string;
  reason?: string;
  url: string;
}

export interface DigestContent {
  firstName: string;
  intro: string;
  people: DigestItem[];
  events: DigestItem[];
  jobs: DigestItem[];
  topics: DigestItem[];
  unsubscribeUrl: string;
  /** Defaults to weekly wording. */
  frequency?: 'daily' | 'weekly';
}

function section(title: string, colour: string, items: DigestItem[]): string {
  if (items.length === 0) return '';
  const rows = items
    .map(
      (it) => `<tr><td style="padding:0 0 14px 0;">
        <a href="${escapeHtml(it.url)}" style="font:600 15px/21px Arial,sans-serif;color:${C.clay};text-decoration:none;">${escapeHtml(it.title)}</a>
        ${it.subtitle ? `<br><span style="font:13px/19px Arial,sans-serif;color:${C.stone};">${escapeHtml(it.subtitle)}</span>` : ''}
        ${it.reason ? `<br><span style="font:13px/19px Arial,sans-serif;color:${C.forest};">${escapeHtml(it.reason)}</span>` : ''}
      </td></tr>`
    )
    .join('');
  return `<h2 style="margin:24px 0 12px 0;font:700 13px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:${colour};">${escapeHtml(title)}</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">${rows}</table>`;
}

export function digestEmail(d: DigestContent): { subject: string; html: string; text: string } {
  const name = safeName(d.firstName);
  const daily = d.frequency === 'daily';
  const period = daily ? 'today' : 'your week';
  const subject = name ? `${name}, ${period} on Join Jamii` : `${daily ? 'Today' : 'Your week'} on Join Jamii`;
  const base = appBase();

  const html = layout({
    title: subject,
    preheader: d.intro,
    body: `
      <h1 style="margin:0 0 8px 0;font:700 26px/32px Georgia,serif;color:${C.clay};">${name ? `Habari, ${escapeHtml(name)}` : 'Habari'}.</h1>
      <p style="margin:0 0 8px 0;font:15px/23px Arial,sans-serif;color:${C.clay};">${escapeHtml(d.intro)}</p>
      ${section('People to meet', C.terracotta, d.people)}
      ${section('Events coming up', C.gold, d.events)}
      ${section('Jobs for you', C.forest, d.jobs)}
      ${section('Conversations', C.stone, d.topics)}
      ${button(`${base}/dashboard`, 'Open Join Jamii')}`,
    footer: `You get this ${daily ? 'daily' : 'weekly'} because you’re a Join Jamii member. <a href="${escapeHtml(d.unsubscribeUrl)}" style="color:${C.stone};">Unsubscribe</a>`,
  });

  const list = (title: string, items: DigestItem[]) =>
    items.length
      ? `\n${title.toUpperCase()}\n${items
          .map((i) => `- ${i.title}${i.subtitle ? ` (${i.subtitle})` : ''}${i.reason ? `\n  ${i.reason}` : ''}\n  ${i.url}`)
          .join('\n')}\n`
      : '';

  const text = `${name ? `Habari, ${name}` : 'Habari'}.

${d.intro}
${list('People to meet', d.people)}${list('Events coming up', d.events)}${list('Jobs for you', d.jobs)}${list('Conversations', d.topics)}
Open Join Jamii: ${base}/dashboard

Unsubscribe: ${d.unsubscribeUrl}`;

  return { subject, html, text };
}

// ---------------------------------------------------------------- business accounts

export function businessCodeEmail(opts: { code: string; companyName: string }): { subject: string; html: string; text: string } {
  const subject = `${opts.code} is your Join Jamii business verification code`;
  const html = layout({
    title: subject,
    preheader: `Confirm this address for ${opts.companyName} on Join Jamii.`,
    body: `
      <h1 style="margin:0 0 16px 0;font:700 24px/30px Georgia,serif;color:${C.clay};">Confirm your work email</h1>
      <p style="margin:0 0 16px 0;font:15px/23px Arial,sans-serif;color:${C.clay};">Someone is setting up a business account for <strong>${escapeHtml(opts.companyName)}</strong> on Join Jamii with this address. Enter this code to confirm it:</p>
      <p style="margin:0 0 16px 0;font:700 32px/40px Arial,sans-serif;letter-spacing:6px;color:${C.terracotta};">${escapeHtml(opts.code)}</p>
      <p style="margin:0;font:13px/20px Arial,sans-serif;color:${C.stone};">It expires in 15 minutes. If this wasn’t you or a colleague, ignore this email.</p>`,
    footer: 'You’re receiving this because this address was entered on a Join Jamii business application.',
  });
  const text = `Confirm your work email for ${opts.companyName} on Join Jamii.\n\nYour code: ${opts.code}\n\nIt expires in 15 minutes. If this wasn't you or a colleague, ignore this email.`;
  return { subject, html, text };
}

export function businessLeadEmail(opts: {
  companyName: string;
  memberName: string;
  message: string;
  contactEmail: string;
  contactPhone?: string | null;
  leadsUrl: string;
}): { subject: string; html: string; text: string } {
  const who = safeName(opts.memberName) || 'A Join Jamii member';
  const subject = `New enquiry for ${opts.companyName} from ${who}`;
  const html = layout({
    title: subject,
    preheader: opts.message.slice(0, 120),
    body: `
      <h1 style="margin:0 0 16px 0;font:700 24px/30px Georgia,serif;color:${C.clay};">${escapeHtml(who)} asked for information</h1>
      <p style="margin:0 0 16px 0;padding:16px 20px;background:${C.paper};border-left:3px solid ${C.gold};font:15px/23px Arial,sans-serif;color:${C.clay};white-space:pre-wrap;">${escapeHtml(opts.message)}</p>
      <p style="margin:0 0 16px 0;font:15px/23px Arial,sans-serif;color:${C.clay};">Reply to: <strong>${escapeHtml(opts.contactEmail)}</strong>${opts.contactPhone ? `<br>Phone: <strong>${escapeHtml(opts.contactPhone)}</strong>` : ''}</p>
      ${button(opts.leadsUrl, 'See all enquiries')}`,
    footer: 'The member chose to share these details with you through Join Jamii. Please only use them to answer this enquiry.',
  });
  const text = `${who} asked ${opts.companyName} for information on Join Jamii:\n\n${opts.message}\n\nReply to: ${opts.contactEmail}${opts.contactPhone ? `\nPhone: ${opts.contactPhone}` : ''}\n\nAll enquiries: ${opts.leadsUrl}`;
  return { subject, html, text };
}

export function sponsoredEmail(opts: {
  companyName: string;
  topicLabel: string;
  subject: string;
  body: string;
  ctaUrl: string;
  ctaLabel: string;
  unsubscribeUrl: string;
}): { subject: string; html: string; text: string } {
  const paragraphs = opts.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px 0;font:15px/23px Arial,sans-serif;color:${C.clay};white-space:pre-wrap;">${escapeHtml(p.trim())}</p>`)
    .join('');
  const html = layout({
    title: opts.subject,
    preheader: `Sponsored by ${opts.companyName}`,
    body: `
      <p style="margin:0 0 12px 0;font:700 12px Arial,sans-serif;letter-spacing:1px;text-transform:uppercase;color:${C.stone};">Sponsored · ${escapeHtml(opts.companyName)}</p>
      <h1 style="margin:0 0 16px 0;font:700 24px/30px Georgia,serif;color:${C.clay};">${escapeHtml(opts.subject)}</h1>
      ${paragraphs}
      ${button(opts.ctaUrl, opts.ctaLabel)}`,
    footer: `You’re getting this because you opted in to sponsored emails about ${escapeHtml(opts.topicLabel)}. Join Jamii never shares your email with ${escapeHtml(opts.companyName)}. <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:${C.stone};">Stop sponsored emails</a>`,
  });
  const text = `Sponsored by ${opts.companyName}\n\n${opts.subject}\n\n${opts.body}\n\n${opts.ctaLabel}: ${opts.ctaUrl}\n\nYou're getting this because you opted in to sponsored emails about ${opts.topicLabel}. Join Jamii never shares your email with ${opts.companyName}. Stop sponsored emails: ${opts.unsubscribeUrl}`;
  return { subject: `[Sponsored] ${opts.subject}`, html, text };
}

/** News and offers from Join Jamii, only for members who said yes to them. */
export function newsEmail(opts: {
  subject: string;
  body: string;
  ctaUrl: string | null;
  ctaLabel: string | null;
  unsubscribeUrl: string;
}): { subject: string; html: string; text: string } {
  const label = opts.ctaLabel || 'Find out more';
  const paragraphs = opts.body
    .split(/\n{2,}/)
    .map((p) => `<p style="margin:0 0 16px 0;font:15px/23px Arial,sans-serif;color:${C.clay};white-space:pre-wrap;">${escapeHtml(p.trim())}</p>`)
    .join('');
  const html = layout({
    title: opts.subject,
    preheader: opts.body.replace(/\s+/g, ' ').slice(0, 120),
    body: `
      <h1 style="margin:0 0 16px 0;font:700 24px/30px Georgia,serif;color:${C.clay};">${escapeHtml(opts.subject)}</h1>
      ${paragraphs}
      ${opts.ctaUrl ? button(opts.ctaUrl, label) : ''}`,
    footer: `You’re getting this because you asked for news and offers from Join Jamii. <a href="${escapeHtml(opts.unsubscribeUrl)}" style="color:${C.stone};">Unsubscribe</a>`,
  });
  const text = `${opts.subject}\n\n${opts.body}${opts.ctaUrl ? `\n\n${label}: ${opts.ctaUrl}` : ''}\n\nYou're getting this because you asked for news and offers from Join Jamii. Unsubscribe: ${opts.unsubscribeUrl}`;
  return { subject: opts.subject, html, text };
}
