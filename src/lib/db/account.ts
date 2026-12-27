import pool, { query } from './index';

/**
 * Everything the platform holds about one member, for a UK GDPR subject access
 * / data portability request (Articles 15 and 20). Returned as plain JSON.
 */
export async function exportAccountData(profileId: string): Promise<Record<string, unknown>> {
  const one = (sql: string) => query(sql, [profileId]);

  const [
    profile,
    posts,
    postComments,
    postLikes,
    jobs,
    jobApplications,
    events,
    eventAttendance,
    eventTickets,
    services,
    connections,
    forumTopics,
    forumPosts,
    invitations,
    payments,
    reports,
    photos,
    emailPreferences,
    shopClaims,
    shopSuggestions,
  ] = await Promise.all([
    one(`SELECT * FROM profiles WHERE id = $1`),
    one(`SELECT * FROM posts WHERE user_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM post_comments WHERE user_id = $1 ORDER BY created_at`),
    one(`SELECT post_id, created_at FROM post_likes WHERE user_id = $1`),
    one(`SELECT * FROM jobs WHERE posted_by = $1 ORDER BY created_at`),
    one(`SELECT * FROM job_applications WHERE user_id = $1`),
    one(`SELECT * FROM events WHERE created_by = $1 ORDER BY created_at`),
    one(`SELECT * FROM event_attendees WHERE user_id = $1`),
    one(`SELECT * FROM event_tickets WHERE profile_id = $1`),
    one(`SELECT * FROM services WHERE provider_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM connections WHERE requester_id = $1 OR addressee_id = $1`),
    one(`SELECT * FROM forum_topics WHERE author_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM forum_posts WHERE author_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM invitations WHERE inviter_id = $1 OR invitee_profile_id = $1`),
    one(
      `SELECT id, product_type, reference_id, amount, currency, status, created_at, paid_at, refunded_at
       FROM payments WHERE profile_id = $1 ORDER BY created_at`
    ),
    one(
      `SELECT content_type, content_id, reason, details, status, created_at
       FROM content_reports WHERE reporter_id = $1`
    ),
    one(`SELECT url, post_id, created_at FROM photos WHERE user_id = $1 ORDER BY created_at`),
    one(`SELECT * FROM notification_preferences WHERE user_id = $1`),
    one(
      `SELECT s.name AS shop, c.role, c.contact_phone, c.proof, c.description, c.status, c.review_note, c.created_at
       FROM shop_claims c JOIN directory_shops s ON s.id = c.shop_id WHERE c.profile_id = $1 ORDER BY c.created_at`
    ),
    one(
      `SELECT name, street, town, postcode, country, phone, website, note, status, review_note, created_at
       FROM shop_suggestions WHERE profile_id = $1 ORDER BY created_at`
    ),
  ]);

  const p = (profile[0] ?? {}) as Record<string, unknown>;
  // Internal identifiers that mean nothing to the member.
  delete p.cognito_sub;
  delete p.stripe_customer_id;

  return {
    exported_at: new Date().toISOString(),
    profile: p,
    posts,
    post_comments: postComments,
    post_likes: postLikes,
    jobs,
    job_applications: jobApplications,
    events_organised: events,
    event_attendance: eventAttendance,
    event_tickets: eventTickets,
    services,
    connections,
    forum_topics: forumTopics,
    forum_replies: forumPosts,
    invitations,
    payments,
    reports_made: reports,
    photos,
    notification_preferences: emailPreferences,
    shop_claims: shopClaims,
    shop_suggestions: shopSuggestions,
  };
}

/**
 * Reasons the account cannot be deleted yet. Today: upcoming events with paid
 * tickets, because deleting the organiser would delete the buyers' tickets.
 */
export async function accountDeletionBlockers(profileId: string): Promise<string[]> {
  const rows = await query<{ title: string }>(
    `SELECT DISTINCT e.title FROM events e
     JOIN event_tickets t ON t.event_id = e.id AND t.status = 'valid'
     WHERE e.created_by = $1 AND e.start_date >= NOW()`,
    [profileId]
  );
  return rows.map(
    (r) => `You have sold tickets for the upcoming event "${r.title}". Cancel and refund it first, or contact us.`
  );
}

/**
 * Erase a member. Most content cascades with the profile row (schema uses
 * ON DELETE CASCADE). Forum topics and replies are kept but anonymised
 * (author set to NULL) so threads still make sense. Payment rows are kept with
 * profile_id NULL as financial records. Their reports are kept anonymised.
 *
 * Returns the URLs of their stored photos, for the caller to delete.
 */
export async function deleteAccount(profileId: string): Promise<string[]> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    // The lock makes a photo upload in progress wait, then fail, rather than
    // slip in after the list is read and leave its file behind.
    await client.query('SELECT id FROM profiles WHERE id = $1 FOR UPDATE', [profileId]);
    const photos = await client.query<{ url: string }>(
      `SELECT url FROM photos WHERE user_id = $1
       UNION SELECT avatar_url FROM profiles WHERE id = $1 AND avatar_url IS NOT NULL`,
      [profileId]
    );
    // Free the places the member held at events before their tickets go.
    await client.query(
      `UPDATE events e SET current_attendees = GREATEST(e.current_attendees - t.qty, 0)
       FROM (SELECT event_id, SUM(quantity)::int AS qty FROM event_tickets
             WHERE profile_id = $1 AND status = 'valid' GROUP BY event_id) t
       WHERE e.id = t.event_id`,
      [profileId]
    );
    // And the places they held at free events.
    await client.query(
      `UPDATE events e SET current_attendees = GREATEST(e.current_attendees - 1, 0)
       FROM event_attendees a
       WHERE a.event_id = e.id AND a.user_id = $1 AND a.status = 'attending'`,
      [profileId]
    );
    const liked = await client.query<{ post_id: string }>(
      'SELECT post_id FROM post_likes WHERE user_id = $1',
      [profileId]
    );
    await client.query('DELETE FROM profiles WHERE id = $1', [profileId]);
    // Keep like counts on other members' posts accurate.
    if (liked.rows.length > 0) {
      await client.query(
        `UPDATE posts SET likes_count = (SELECT COUNT(*) FROM post_likes WHERE post_id = posts.id)
         WHERE id = ANY($1::uuid[])`,
        [liked.rows.map((r) => r.post_id)]
      );
    }
    await client.query('COMMIT');
    return photos.rows.map((r) => r.url);
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
