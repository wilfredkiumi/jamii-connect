import { Alert } from 'react-native';

import { api } from './api';

type ContentType = 'post' | 'job' | 'event' | 'service' | 'profile' | 'photo';

/** Lets a member report content to the Join Jamii team (App Store guideline 1.2). */
export function reportContent(contentType: ContentType, contentId: string) {
  const send = async (reason: 'spam' | 'scam' | 'harassment' | 'hate' | 'misleading' | 'other') => {
    const { error } = await api.reportContent({ content_type: contentType, content_id: contentId, reason });
    Alert.alert(error ? 'Report not sent' : 'Thanks for telling us', error ? error.message : 'Our team will review it within 24 hours.');
  };
  Alert.alert('Report this', 'What’s wrong with it?', [
    { text: 'Spam', onPress: () => send('spam') },
    { text: 'Scam or fraud', onPress: () => send('scam') },
    { text: 'Harassment or hate', onPress: () => send('harassment') },
    { text: 'Misleading', onPress: () => send('misleading') },
    { text: 'Something else', onPress: () => send('other') },
    { text: 'Cancel', style: 'cancel' },
  ]);
}

/**
 * Asks to confirm, then blocks a member: their posts and profile disappear for
 * you, yours for them, and any connection between you ends.
 */
export function confirmBlock(memberId: string, name: string | null, onDone?: () => void) {
  const who = name?.trim().split(/\s+/)[0] || 'this member';
  Alert.alert(
    `Block ${who}?`,
    'You won’t see each other’s posts or profiles, and any connection between you ends. They aren’t told. You can unblock them from Me, Blocked members.',
    [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Block',
        style: 'destructive',
        onPress: async () => {
          const { error } = await api.blockMember(memberId);
          if (error) return Alert.alert('Not blocked', error.message);
          Alert.alert(`${who} is blocked`, 'You won’t see their posts any more.');
          onDone?.();
        },
      },
    ]
  );
}
