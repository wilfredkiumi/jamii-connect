import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHandler } from './handler.mjs';
import { greetingName, welcomeEmail } from './email.mjs';

const event = (attrs = {}, triggerSource = 'PostConfirmation_ConfirmSignUp') => ({
  triggerSource,
  request: {
    userAttributes: { sub: 's1', email: 'a@example.com', email_verified: 'true', given_name: 'Amina', family_name: 'Okoro', ...attrs },
  },
});
const setup = ({ rows = [{ id: 'p1' }], queryError, emailError } = {}) => {
  const calls = { query: [], email: [] };
  const handler = createHandler({
    query: async (...a) => { calls.query.push(a); if (queryError) throw queryError; return { rows }; },
    sendEmail: async (...a) => { calls.email.push(a); if (emailError) throw emailError; },
  });
  return { handler, calls };
};

test('new member gets a profile and one email', async () => {
  const { handler, calls } = setup();
  const e = event();
  assert.equal(await handler(e), e);
  assert.deepEqual(calls.query[0][1].slice(0, 3), ['s1', 'a@example.com', 'Amina Okoro']);
  assert.equal(calls.email.length, 1);
  assert.equal(calls.email[0][0], 'a@example.com');
});

test('no email when the profile already exists', async () => {
  const { handler, calls } = setup({ rows: [] });
  await handler(event());
  assert.equal(calls.email.length, 0);
});

test('password resets and unverified emails are ignored', async () => {
  const { handler, calls } = setup();
  await handler(event({}, 'PostConfirmation_ConfirmForgotPassword'));
  await handler(event({ email_verified: 'false' }));
  assert.equal(calls.query.length, 0);
  assert.equal(calls.email.length, 0);
});

test('database and email failures never block the member', async () => {
  const db = setup({ queryError: new Error('down') });
  const e = event();
  assert.equal(await db.handler(e), e);
  assert.equal(db.calls.email.length, 0);
  const mail = setup({ emailError: new Error('down') });
  assert.equal(await mail.handler(e), e);
});

test('names are only used when they look like names', () => {
  for (const ok of ['Amina', "N'Golo", 'José María', 'Ọláyínká', 'Anne-Marie']) assert.equal(greetingName(ok), ok);
  for (const bad of ['', undefined, 'Win £500 www.evil.example', '<b>x</b>', 'a'.repeat(60)]) assert.equal(greetingName(bad), '');
  assert.match(welcomeEmail("N'Golo").html, /Karibu, N&#39;Golo!/);
  assert.match(welcomeEmail('<script>').html, />Karibu!</);
});
