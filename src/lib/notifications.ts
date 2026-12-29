import { notifyMember } from '@/lib/push/send';
import { getPreferences, insertNotification, pushAllowed, type NotificationCategory } from '@/lib/db/notifications';

export interface NotifyInput {
  category: NotificationCategory;
  type: string;
  title: string;
  body: string;
  /** Website path to open, e.g. /events/123. The app maps it to a screen (apps/mobile/src/lib/app-links.ts). */
  url: string;
  actorId?: string | null;
}

/**
 * Records a notification in the member's in-app inbox, then sends a push to
 * their phone unless they've turned that category off.
 *
 * Never throws, so a failed notification can't fail the request that caused
 * it. Call it from `after()`.
 */
export async function notify(userId: string, n: NotifyInput): Promise<void> {
  try {
    await insertNotification({
      user_id: userId,
      category: n.category,
      type: n.type,
      title: n.title,
      body: n.body,
      url: n.url,
      actor_id: n.actorId ?? null,
    });
  } catch (error) {
    console.error('In-app notification not saved', error);
  }
  try {
    const prefs = await getPreferences(userId);
    if (!pushAllowed(prefs, n.category)) return;
  } catch {
    // Can't read preferences: fall through and send, the safer default for direct activity.
  }
  await notifyMember(userId, { title: n.title, body: n.body, url: n.url });
}
