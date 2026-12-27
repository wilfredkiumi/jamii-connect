import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Alert, Text, View } from 'react-native';

import { QueryList } from '@/components/list-screen';
import { Avatar, Button, Card } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { space, type } from '@/lib/theme';

type Blocked = { id: string; full_name: string | null; avatar_url: string | null; blocked_at: string };

/** Members you've blocked, with a way to unblock each one. */
export default function BlockedMembers() {
  return (
    <QueryList<Blocked>
      queryKey={['blocked']}
      queryFn={() => unwrap(api.listBlocked())}
      renderItem={(member) => <BlockedRow member={member} />}
      empty={{ title: 'You haven’t blocked anyone', body: 'To block someone, open their profile or a post of theirs and choose Block.' }}
    />
  );
}

function BlockedRow({ member }: { member: Blocked }) {
  const queryClient = useQueryClient();
  const unblock = useMutation({
    mutationFn: () => unwrap(api.unblockMember(member.id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['blocked'] });
      queryClient.invalidateQueries({ queryKey: ['block', member.id] });
      queryClient.invalidateQueries({ queryKey: ['posts'] });
    },
    onError: (error) => Alert.alert('Not unblocked', error.message),
  });
  return (
    <Card>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar uri={member.avatar_url} name={member.full_name} />
        <Text style={[type.heading, { flex: 1 }]} numberOfLines={1}>
          {member.full_name ?? 'Jamii member'}
        </Text>
        <Button title="Unblock" variant="secondary" loading={unblock.isPending} onPress={() => unblock.mutate()} style={{ height: 36 }} />
      </View>
    </Card>
  );
}
