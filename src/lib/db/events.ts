import { isUuid, query, queryOne } from './index';
import type { Event, EventWithOrganizer } from '@/types/database';

export type { Event, EventWithOrganizer };

/** One event. Pass the viewer's profile id to fill in `is_attending`. */
export async function getEvent(id: string, viewerId?: string): Promise<EventWithOrganizer | null> {
  if (!isUuid(id)) return null;
  return queryOne<EventWithOrganizer>(
    `SELECT e.*,
      json_build_object(
        'id', pr.id,
        'full_name', pr.full_name,
        'avatar_url', pr.avatar_url,
        'location', pr.location,
        'country', pr.country,
        'profession', pr.profession,
        'company', pr.company,
        'bio', pr.bio,
        'heritage_countries', pr.heritage_countries,
        'is_verified', pr.is_verified,
        'account_type', pr.account_type
      ) AS organizer,
      COALESCE($2::uuid IS NOT NULL AND EXISTS (
        SELECT 1 FROM event_attendees a
        WHERE a.event_id = e.id AND a.user_id = $2 AND a.status = 'attending'
      ), FALSE) AS is_attending
     FROM events e
     JOIN profiles pr ON e.created_by = pr.id
     WHERE e.id = $1`,
    [id, viewerId ?? null]
  );
}

export type AttendResult =
  | {
      ok: true;
      attending: boolean;
      current_attendees: number;
      /** True only when this call added the RSVP (not a repeat tap), so the organiser hears once. */
      newly_attending: boolean;
      event: { title: string; created_by: string };
    }
  | { ok: false; reason: 'not_found' | 'closed' | 'paid' | 'full' };

/**
 * Marks a member as going to a free event, or not going. One statement each
 * way, so the attendee count and the RSVP row can't drift apart, and a full
 * event can't be overbooked by two members tapping at once (the row lock on
 * the event makes the second wait and then see the new count).
 */
export async function setAttendance(eventId: string, profileId: string, attending: boolean): Promise<AttendResult> {
  const event = await queryOne<Pick<Event, 'title' | 'created_by' | 'is_free' | 'start_date' | 'max_attendees' | 'current_attendees'>>(
    'SELECT title, created_by, is_free, start_date, max_attendees, current_attendees FROM events WHERE id = $1',
    [eventId]
  );
  if (!event) return { ok: false, reason: 'not_found' };

  if (!attending) {
    const row = await queryOne<{ current_attendees: number }>(
      `WITH gone AS (
         DELETE FROM event_attendees WHERE event_id = $1 AND user_id = $2 AND status = 'attending' RETURNING 1
       )
       UPDATE events SET current_attendees = GREATEST(current_attendees - (SELECT COUNT(*) FROM gone)::int, 0)
       WHERE id = $1 RETURNING current_attendees`,
      [eventId, profileId]
    );
    return {
      ok: true,
      attending: false,
      current_attendees: row?.current_attendees ?? 0,
      newly_attending: false,
      event: { title: event.title, created_by: event.created_by },
    };
  }

  if (!event.is_free) return { ok: false, reason: 'paid' };
  if (new Date(event.start_date) <= new Date()) return { ok: false, reason: 'closed' };

  const row = await queryOne<{ current_attendees: number; added: number }>(
    `WITH ev AS (
       SELECT id FROM events
       WHERE id = $1 AND (max_attendees IS NULL OR current_attendees < max_attendees
         OR EXISTS (SELECT 1 FROM event_attendees WHERE event_id = $1 AND user_id = $2 AND status = 'attending'))
       FOR UPDATE
     ),
     added AS (
       INSERT INTO event_attendees (event_id, user_id, status)
       SELECT id, $2, 'attending' FROM ev
       ON CONFLICT (event_id, user_id) DO UPDATE SET status = 'attending'
         WHERE event_attendees.status <> 'attending'
       RETURNING 1
     )
     UPDATE events SET current_attendees = current_attendees + (SELECT COUNT(*) FROM added)::int
     WHERE id = (SELECT id FROM ev) RETURNING current_attendees, (SELECT COUNT(*) FROM added)::int AS added`,
    [eventId, profileId]
  );
  if (!row) return { ok: false, reason: 'full' };
  return {
    ok: true,
    attending: true,
    current_attendees: row.current_attendees,
    newly_attending: row.added > 0,
    event: { title: event.title, created_by: event.created_by },
  };
}

export async function listEvents(options?: {
  limit?: number;
  offset?: number;
  event_type?: string;
  country?: string;
  is_free?: boolean;
  upcoming_only?: boolean;
  q?: string;
  /** Signed-in profile id, used to compute `is_attending`. */
  viewer_id?: string;
}): Promise<EventWithOrganizer[]> {
  const conditions: string[] = [];
  const params: unknown[] = [];
  let i = 1;

  if (options?.event_type) {
    conditions.push(`e.event_type = $${i++}`);
    params.push(options.event_type);
  }
  if (options?.country) {
    conditions.push(`e.country = $${i++}`);
    params.push(options.country);
  }
  if (options?.is_free !== undefined) {
    conditions.push(`e.is_free = $${i++}`);
    params.push(options.is_free);
  }
  if (options?.upcoming_only !== false) {
    conditions.push(`e.start_date >= $${i++}`);
    params.push(new Date().toISOString());
  }

  if (options?.q) {
    // One placeholder reused across columns. The value is parameterized, so
    // this is injection-safe; note that `%` or `_` typed by the user still act
    // as wildcards, which for a search box is acceptable behaviour.
    conditions.push(`(e.title ILIKE $${i} OR e.description ILIKE $${i} OR e.location ILIKE $${i})`);
    params.push(`%${options.q}%`);
    i++;
  }

  const where = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
  const limit = options?.limit || 20;
  const offset = options?.offset || 0;

  const viewerParam = i + 2; // sits after the limit/offset placeholders
  params.push(limit, offset, options?.viewer_id ?? null);
  return query<EventWithOrganizer>(
    `SELECT e.*,
      json_build_object(
        'id', pr.id,
        'full_name', pr.full_name,
        'avatar_url', pr.avatar_url,
        'location', pr.location,
        'country', pr.country,
        'profession', pr.profession,
        'company', pr.company,
        'bio', pr.bio,
        'heritage_countries', pr.heritage_countries,
        'is_verified', pr.is_verified,
        'account_type', pr.account_type
      ) AS organizer,
      COALESCE($${viewerParam}::uuid IS NOT NULL AND EXISTS (
        SELECT 1 FROM event_attendees a
        WHERE a.event_id = e.id AND a.user_id = $${viewerParam} AND a.status = 'attending'
      ), FALSE) AS is_attending
     FROM events e
     JOIN profiles pr ON e.created_by = pr.id
     ${where}
     ORDER BY
       CASE WHEN e.featured_until > NOW() THEN 0 ELSE 1 END,
       e.start_date ASC
     LIMIT $${i++} OFFSET $${i}`,
    params
  );
}

export async function createEvent(data: Omit<Event, 'id' | 'current_attendees' | 'featured_until' | 'created_at' | 'updated_at'>): Promise<Event> {
  const rows = await query<Event>(
    `INSERT INTO events (
      created_by, title, description, image_url, start_date, end_date,
      location, country, is_virtual, event_type, price, currency,
      max_attendees, is_free, registration_url, tags
    ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
    RETURNING *`,
    [
      data.created_by, data.title, data.description, data.image_url,
      data.start_date, data.end_date, data.location, data.country,
      data.is_virtual, data.event_type, data.price, data.currency,
      data.max_attendees, data.is_free, data.registration_url, data.tags,
    ]
  );
  return rows[0];
}
