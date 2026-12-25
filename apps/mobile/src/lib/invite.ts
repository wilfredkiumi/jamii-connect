import { useQuery } from '@tanstack/react-query';
import { Alert, Share } from 'react-native';

import { api, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';

/** The member's reusable invite link, and a way to open the phone's share sheet with it. */
export function useInvite() {
  const { member } = useAuth();
  const link = useQuery({
    // Keyed by member: the cache outlives sign-out, and a link credits whoever owns it.
    queryKey: ['invite-link', member?.sub],
    enabled: Boolean(member),
    staleTime: Infinity,
    queryFn: async () => `${API_URL}/invite/${(await unwrap(api.getInviteLink())).invitation.code}`,
  });

  const share = async () => {
    const url = link.data ?? (await link.refetch()).data;
    if (!url) {
      Alert.alert('We couldn’t get your invite link', 'Check your connection and try again.');
      return;
    }
    try {
      await Share.share({ message: `Join me on Join Jamii, the home for the African & Caribbean diaspora. ${url}` });
    } catch {
      Alert.alert('We couldn’t open sharing', `Your invite link is ${url}`);
    }
  };

  return { url: link.data, loading: link.isFetching, share };
}
