const SITE = 'https://joinjamii.com';

const escapeHtml = (s) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * The name comes from the sign-up form, so anyone can type anything. Keep only
 * something that looks like a first name, or greet without one.
 */
export function greetingName(givenName) {
  const name = (givenName ?? '').trim();
  return /^[\p{L}\p{M}][\p{L}\p{M}' \-’]{0,39}$/u.test(name) ? name : '';
}

const STEPS = [
  ['Say where home is', 'Add your heritage and where you live now, so people from your community can find you.'],
  ['Share what you do', 'Your profession and skills help with jobs, services and introductions.'],
  ['Introduce yourself', 'A short bio makes it easier for people to say hello.'],
];

export function welcomeEmail(givenName) {
  const name = greetingName(givenName);
  const heading = name ? `Karibu, ${name}!` : 'Karibu!';
  const profileUrl = `${SITE}/profile`;
  const font = "font-family:'DM Sans',-apple-system,'Segoe UI',Helvetica,Arial,sans-serif;";

  const text = [
    heading,
    '',
    'Welcome to Jamii. In Swahili, jamii means family and community, and we are glad you are part of ours.',
    '',
    'Complete your profile so the right people can find you. It takes about two minutes:',
    '',
    ...STEPS.map(([title, body]) => `- ${title}. ${body}`),
    '',
    `Complete your profile: ${profileUrl}`,
    '',
    `You can switch your public profile off at any time on your profile page.`,
    '',
    `You are getting this email because you created an account at ${SITE}.`,
  ].join('\n');

  const steps = STEPS.map(
    ([title, body], i) => `
          <tr>
            <td width="36" valign="top" style="padding:0 12px 18px 0;">
              <div style="${font}width:28px;height:28px;line-height:28px;border-radius:14px;background:#FFEDD5;color:#C2410C;font-size:14px;font-weight:700;text-align:center;">${i + 1}</div>
            </td>
            <td valign="top" style="${font}padding:0 0 18px;font-size:15px;line-height:22px;color:#57534E;">
              <strong style="color:#1C1917;">${title}</strong><br>${body}
            </td>
          </tr>`
  ).join('');

  const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Welcome to Jamii</title>
</head>
<body style="margin:0;padding:0;background:#F5F5F4;">
<div style="display:none;max-height:0;overflow:hidden;">Complete your profile so your community can find you.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F5F5F4;">
  <tr>
    <td align="center" style="padding:32px 16px;">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#FFFFFF;border-radius:16px;overflow:hidden;">
        <tr>
          <td style="background:#1C1917;padding:22px 32px;">
            <table role="presentation" cellpadding="0" cellspacing="0"><tr>
              <td style="padding-right:12px;"><img src="${SITE}/jamii-icon-512.png" width="36" height="36" alt="" style="display:block;border-radius:8px;"></td>
              <td style="${font}font-size:20px;font-weight:700;color:#FFFFFF;">Jamii</td>
            </tr></table>
          </td>
        </tr>
        <tr>
          <td style="padding:36px 32px 12px;">
            <h1 style="${font}margin:0 0 14px;font-size:28px;line-height:34px;color:#1C1917;">${escapeHtml(heading)}</h1>
            <p style="${font}margin:0 0 14px;font-size:16px;line-height:25px;color:#44403C;">Welcome to Jamii. In Swahili, <em>jamii</em> means family and community, and we are glad you are part of ours.</p>
            <p style="${font}margin:0 0 24px;font-size:16px;line-height:25px;color:#44403C;">Complete your profile so the right people can find you. It takes about two minutes.</p>
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0">${steps}
            </table>
          </td>
        </tr>
        <tr>
          <td style="padding:4px 32px 32px;">
            <a href="${profileUrl}" style="${font}display:inline-block;background:#C2410C;color:#FFFFFF;text-decoration:none;font-size:16px;font-weight:600;padding:14px 28px;border-radius:8px;">Complete your profile</a>
            <p style="${font}margin:22px 0 0;font-size:14px;line-height:21px;color:#57534E;">You can switch your public profile off at any time on your profile page.</p>
          </td>
        </tr>
        <tr>
          <td style="${font}padding:20px 32px;border-top:1px solid #E7E5E4;font-size:12px;line-height:18px;color:#78716C;">
            You are getting this email because you created an account at <a href="${SITE}" style="color:#78716C;">joinjamii.com</a>.
            <a href="${SITE}/privacy" style="color:#78716C;">Privacy Policy</a>
          </td>
        </tr>
      </table>
    </td>
  </tr>
</table>
</body>
</html>`;

  return { subject: 'Karibu! Welcome to Jamii', text, html };
}
