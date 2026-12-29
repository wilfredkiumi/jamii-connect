import { deviceTokens, removeTokens } from '@/lib/db/push';

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';

export interface PushMessage {
  title: string;
  body: string;
  /** Website path to open when the notification is tapped, e.g. /events/123. The app maps it to a screen (apps/mobile/src/lib/app-links.ts). */
  url: string;
}

interface ExpoTicket {
  status: 'ok' | 'error';
  message?: string;
  details?: { error?: string };
}

/**
 * Sends a push notification to every phone the member has signed in on.
 *
 * Never throws: a failed notification must not fail the request that caused
 * it. Call it from `after()` so the member's own request isn't slowed down.
 */
export async function notifyMember(profileId: string, message: PushMessage): Promise<void> {
  try {
    const tokens = await deviceTokens(profileId);
    if (tokens.length === 0) return;

    const response = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        // Only needed if push security is switched on in the Expo project.
        ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
      },
      body: JSON.stringify(
        tokens.map((to) => ({ to, title: message.title, body: message.body, sound: 'default', data: { url: message.url } }))
      ),
    });
    if (!response.ok) {
      console.error('Expo push failed', response.status, await response.text().catch(() => ''));
      return;
    }

    // Tickets come back in the same order as the messages.
    const { data } = (await response.json()) as { data?: ExpoTicket[] };
    const gone = (data ?? []).flatMap((ticket, i) =>
      ticket.status === 'error' && ticket.details?.error === 'DeviceNotRegistered' ? [tokens[i]] : []
    );
    await removeTokens(gone);
  } catch (error) {
    console.error('Push notification not sent', error);
  }
}
