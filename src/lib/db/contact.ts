import { query, queryOne } from './index';

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  handled: boolean;
  created_at: string;
}

export async function saveContactMessage(input: {
  name: string;
  email: string;
  subject?: string | null;
  message: string;
}): Promise<void> {
  await query(
    'INSERT INTO contact_messages (name, email, subject, message) VALUES ($1, $2, $3, $4)',
    [input.name, input.email, input.subject ?? null, input.message]
  );
}

/** Messages from this address in the last hour, to stop the form being used for spam. */
export async function recentContactCount(email: string): Promise<number> {
  const row = await queryOne<{ n: number }>(
    `SELECT COUNT(*)::int AS n FROM contact_messages
     WHERE lower(email) = lower($1) AND created_at > NOW() - INTERVAL '1 hour'`,
    [email]
  );
  return row?.n ?? 0;
}

export async function listContactMessages(handled: boolean): Promise<ContactMessage[]> {
  return query<ContactMessage>(
    'SELECT * FROM contact_messages WHERE handled = $1 ORDER BY created_at DESC LIMIT 200',
    [handled]
  );
}

export async function markContactHandled(id: string): Promise<void> {
  await query('UPDATE contact_messages SET handled = TRUE WHERE id = $1', [id]);
}
