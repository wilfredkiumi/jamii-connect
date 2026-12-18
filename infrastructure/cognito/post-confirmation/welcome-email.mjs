// Branded welcome email. Inline styles and tables only, because most mail
// clients strip <style> blocks and ignore SVG. Colours match src/app/globals.css.
const C = {
  clay: '#1C1917',
  terracotta: '#C2410C',
  gold: '#E8A317',
  forest: '#166534',
  paper: '#FBF7F0',
  stone: '#78716C',
};

const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * The first name goes into the subject line, so only accept something that
 * looks like a name: letters (any script), spaces, hyphens and apostrophes,
 * up to 40 characters. Anything else (links, adverts, digits) gets the
 * generic greeting instead.
 */
export function safeFirstName(raw) {
  const v = String(raw ?? '').normalize('NFC').trim().replace(/\s+/g, ' ');
  if (!v || v.length > 40) return '';
  if (!/^[\p{L}\p{M}][\p{L}\p{M}' \-’]*$/u.test(v)) return '';
  return v;
}

export function welcomeEmail({ firstName, appUrl }) {
  const base = (appUrl || 'https://joinjamii.com').replace(/\/$/, '');
  const profileUrl = `${base}/profile?welcome=1`;
  const hello = firstName ? `Karibu, ${escapeHtml(firstName)}` : 'Karibu';
  const subject = firstName ? `Karibu to Join Jamii, ${firstName}` : 'Karibu to Join Jamii';

  const step = (n, colour, title, body) => `
    <tr><td style="padding:0 0 16px 0;">
      <table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>
        <td valign="top" style="width:32px;">
          <div style="width:24px;height:24px;border-radius:12px;background:${colour};color:#fff;font:600 13px/24px Arial,sans-serif;text-align:center;">${n}</div>
        </td>
        <td valign="top" style="font:15px/22px Arial,sans-serif;color:${C.clay};">
          <strong>${title}</strong><br><span style="color:${C.stone};">${body}</span>
        </td>
      </tr></table>
    </td></tr>`;

  const html = `<!DOCTYPE html>
<html lang="en-GB"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escapeHtml(subject)}</title></head>
<body style="margin:0;padding:0;background:${C.paper};">
<div style="display:none;max-height:0;overflow:hidden;">Your account is ready. Take two minutes to complete your profile so your people can find you.</div>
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
      <h1 style="margin:0 0 8px 0;font:700 28px/34px Georgia,serif;color:${C.clay};">${hello}.</h1>
      <p style="margin:0 0 24px 0;font:italic 17px/24px Georgia,serif;color:${C.terracotta};">Family, away from home.</p>
      <p style="margin:0 0 24px 0;font:15px/23px Arial,sans-serif;color:${C.clay};">
        Your account is ready. Join Jamii connects African and Caribbean families across the diaspora, and the more people know about you, the easier you are to find. Take two minutes to finish your profile:
      </p>
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
        ${step(1, C.terracotta, 'Write a short bio', 'A few lines about you make people far more likely to say hello.')}
        ${step(2, C.gold, 'Tell us where you are and where you’re from', 'We use your city and heritage to show you people and events nearby.')}
        ${step(3, C.forest, 'Share what you do and what you’re looking for', 'Jobs, mentors, services or just friends. Members can then reach out.')}
      </table>
      <table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:12px 0 8px 0;"><tr>
        <td style="border-radius:10px;background:${C.terracotta};">
          <a href="${profileUrl}" style="display:inline-block;padding:14px 28px;font:600 16px Arial,sans-serif;color:#ffffff;text-decoration:none;border-radius:10px;">Complete your profile</a>
        </td>
      </tr></table>
    </td></tr>
    <tr><td style="padding:24px 8px 0 8px;font:13px/20px Arial,sans-serif;color:${C.stone};text-align:center;">
      Find your people, wherever you are.<br>
      You’re receiving this because you created a Join Jamii account with this address.<br>
      <a href="${base}/privacy" style="color:${C.stone};">Privacy</a> · <a href="${base}/contact" style="color:${C.stone};">Contact us</a>
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;

  const text = `${firstName ? `Karibu, ${firstName}` : 'Karibu'}.

Family, away from home.

Your account is ready. Take two minutes to finish your profile so your people can find you:

1. Write a short bio
2. Tell us where you are and where you're from
3. Share what you do and what you're looking for

Complete your profile: ${profileUrl}

Find your people, wherever you are.
You're receiving this because you created a Join Jamii account with this address.
Privacy: ${base}/privacy`;

  return { subject, html, text };
}
