import { Text } from 'react-native';

import { Button, Card } from '@/components/ui';
import { useInvite } from '@/lib/invite';
import { colours, space, type } from '@/lib/theme';

/** Open to every member, trusted or not, as on the website. */
export function InviteCard() {
  const { url, loading, share } = useInvite();
  return (
    <Card style={{ gap: space.sm }}>
      <Text style={type.heading}>Invite your people</Text>
      <Text style={type.small}>Share your link with friends, family and WhatsApp groups. Everyone who joins through it is credited to you.</Text>
      {url ? (
        <Text selectable style={[type.small, { color: colours.clay700, fontWeight: '600' }]}>
          {url.replace(/^https?:\/\//, '')}
        </Text>
      ) : null}
      <Button title="Share invite link" onPress={share} loading={loading} style={{ marginTop: space.xs }} />
    </Card>
  );
}
