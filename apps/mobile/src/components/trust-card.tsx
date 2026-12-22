import Ionicons from '@expo/vector-icons/Ionicons';
import { format } from 'date-fns';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Button, Card } from '@/components/ui';
import { useTrust } from '@/lib/trust';
import { colours, space, type } from '@/lib/theme';

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <View style={{ flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' }}>
      <Ionicons name={done ? 'checkmark-circle' : 'ellipse-outline'} size={18} color={done ? colours.forest : colours.clay300} style={{ marginTop: 1 }} />
      <Text style={[type.small, { flex: 1, color: done ? colours.clay400 : colours.clay700, textDecorationLine: done ? 'line-through' : 'none' }]}>{children}</Text>
    </View>
  );
}

/**
 * Shown to new members until they're trusted: what they can do now and the
 * steps that unlock posting and listings. Same rules as the website.
 */
export function TrustCard() {
  const { data: trust } = useTrust();
  if (!trust || (trust.trusted && trust.can_list)) return null;

  const border = { borderColor: colours.gold, borderWidth: 1 };

  // Trusted, but listings need a mobile number from where they live now.
  if (trust.trusted) {
    if (!trust.phone_available) return null;
    return (
      <Card style={{ ...border, gap: space.sm }}>
        <Text style={type.small}>To post jobs, services or events, verify the mobile number you use in the country you live in now.</Text>
        <Button title="Verify my number" onPress={() => router.push('/verify-phone')} style={{ height: 40 }} />
      </Card>
    );
  }

  // Living back home: they can browse and connect, but posting is for the diaspora.
  if (trust.lives_in_home_country) {
    return (
      <Card style={{ ...border, gap: space.xs }}>
        <Text style={type.heading}>Posting is for members living in the diaspora</Text>
        <Text style={type.small}>
          Your profile says you live in an African or Caribbean country, so you can browse, connect and RSVP, but not post or list. Moved abroad? Update
          where you live and verify your local mobile number.
        </Text>
        <Button title="Update where you live" variant="secondary" onPress={() => router.push('/profile/edit')} style={{ height: 40, marginTop: space.sm }} />
      </Card>
    );
  }

  const unlockDate = trust.unlocks_at ? format(new Date(trust.unlocks_at), 'd MMMM') : null;
  const canVerify = trust.phone_required && !trust.phone_verified && trust.phone_available;

  return (
    <Card style={{ ...border, gap: space.sm }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <Ionicons name="shield-checkmark" size={20} color={colours.gold} />
        <Text style={type.heading}>Unlock your account</Text>
      </View>
      <Text style={type.small}>
        To keep Join Jamii safe, new members can browse, connect and RSVP straight away. Posting and listing jobs, services and events unlock when:
      </Text>
      <Step done={trust.residence_set}>You add the country you live in now</Step>
      {trust.phone_required ? <Step done={trust.phone_verified}>You verify your mobile number</Step> : null}
      {trust.needs_vouch ? (
        <Step done={trust.vouched}>A member who knows you vouches for you from your profile</Step>
      ) : (
        <Step done={trust.vouched}>
          {`A member vouches for you, or you connect with ${trust.connections_needed} members (${trust.connections}/${trust.connections_needed})${unlockDate ? `, or wait until ${unlockDate}` : ''}`}
        </Step>
      )}
      <Text style={[type.small, { fontSize: 12 }]}>Jobs, services and events also need a mobile number from the country you live in now.</Text>
      <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
        {!trust.residence_set ? <Button title="Add your country" onPress={() => router.push('/profile/edit')} style={{ height: 40, flexGrow: 1 }} /> : null}
        {canVerify ? <Button title="Verify my number" onPress={() => router.push('/verify-phone')} style={{ height: 40, flexGrow: 1 }} /> : null}
        <Button title="Find people you know" variant="secondary" onPress={() => router.push('/(tabs)/connections')} style={{ height: 40, flexGrow: 1 }} />
      </View>
    </Card>
  );
}
