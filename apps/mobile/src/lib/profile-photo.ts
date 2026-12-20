import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert } from 'react-native';

import { api, unwrap } from '@/lib/api';
import { pickPhoto } from '@/lib/photos';

type Action = 'camera' | 'library' | 'remove';

/**
 * Change or remove the member's profile photo. `choose()` offers take, choose
 * and (when there is one) remove, then refreshes the profile everywhere.
 */
export function useProfilePhoto(hasPhoto: boolean) {
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: async (action: Action) => {
      if (action === 'remove') return unwrap(api.removeProfilePhoto());
      const picked = await pickPhoto({ source: action, square: true });
      if (!picked) return null;
      return unwrap(api.uploadProfilePhoto({ uri: picked.uri }));
    },
    onSuccess: (result) => {
      if (result) queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (error) => Alert.alert('Photo not saved', error.message),
  });

  const choose = () =>
    Alert.alert('Profile photo', undefined, [
      { text: 'Take a photo', onPress: () => mutation.mutate('camera') },
      { text: 'Choose from library', onPress: () => mutation.mutate('library') },
      ...(hasPhoto ? [{ text: 'Remove photo', style: 'destructive' as const, onPress: () => mutation.mutate('remove') }] : []),
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  return { choose, busy: mutation.isPending };
}
