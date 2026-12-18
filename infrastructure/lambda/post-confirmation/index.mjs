import pg from 'pg';
import { SESv2Client, SendEmailCommand } from '@aws-sdk/client-sesv2';
import { SSMClient, GetParameterCommand } from '@aws-sdk/client-ssm';
import { createHandler } from './handler.mjs';

// The AWS SDK comes with the Lambda runtime; only `pg` is bundled.
const ses = new SESv2Client({ maxAttempts: 1 });
const ssm = new SSMClient({ maxAttempts: 2 });
let pool;

async function getPool() {
  if (!pool) {
    const { Parameter } = await ssm.send(
      new GetParameterCommand({ Name: process.env.DATABASE_URL_PARAM, WithDecryption: true })
    );
    pool = new pg.Pool({
      connectionString: Parameter.Value,
      ssl: { rejectUnauthorized: true },
      max: 1,
      connectionTimeoutMillis: 2500,
      query_timeout: 1500,
    });
    // Neon closes idle connections; without a listener that would crash the process.
    pool.on('error', (err) => console.warn('[post-confirmation] idle connection', err.message));
  }
  return pool;
}

export const handler = createHandler({
  query: async (sql, params) => (await getPool()).query(sql, params),
  sendEmail: (to, { subject, text, html }) =>
    ses.send(
      new SendEmailCommand({
        FromEmailAddress: process.env.EMAIL_FROM,
        Destination: { ToAddresses: [to] },
        Content: {
          Simple: {
            Subject: { Data: subject, Charset: 'UTF-8' },
            Body: { Text: { Data: text, Charset: 'UTF-8' }, Html: { Data: html, Charset: 'UTF-8' } },
          },
        },
      }),
      { abortSignal: AbortSignal.timeout(1500) }
    ),
});
