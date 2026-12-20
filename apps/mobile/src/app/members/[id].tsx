import type { MemberProfile, ProfileWithStats } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Avatar, Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { place } from '@/lib/format';
import { reportContent } from '@/lib/report';
import { radius, space, type } from '@/lib/theme';

export default function Member() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['member', id], queryFn: () => unwrap(api.getMember<MemberProfile>(id)) });
  const me = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const isMe = me.data?.id === id;
  const connect = useMutation({
    mutationFn: () => unwrap(api.createConnection(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['member', id] });
      queryClient.invalidateQueries({ queryKey: ['connections'] });
    },
    onError: (error) => Alert.alert('Request not sent', error.message),
  });

  return (
    <DetailScreen query={query}>
      {() => {
        const m = query.data!;
        const status = m.connection?.status;
        const label =
          status === 'accepted' ? 'Connected' : status === 'pending' ? (m.connection?.sent_by_me ? 'Request sent' : 'Wants to connect') : 'Connect';
        return (
          <>
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <Avatar uri={m.avatar_url} name={m.full_name} size={104} />
              <Text style={type.title}>{m.full_name ?? 'Jamii member'}</Text>
              <Text style={type.small}>{[m.profession, m.company].filter(Boolean).join(' at ')}</Text>
              <Text style={type.small}>{place(m.location, m.country)}</Text>
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
                {m.heritage_countries.map((c) => (
                  <Chip key={c} label={c} tone="gold" />
                ))}
                {m.is_mentor ? <Chip label="Mentor" tone="forest" /> : null}
              </View>
            </View>
            {isMe ? (
              <Button title="Edit your profile" onPress={() => router.push('/profile/edit')} />
            ) : (
              <Button title={label} disabled={Boolean(status)} loading={connect.isPending} onPress={() => connect.mutate()} />
            )}
            {m.bio ? (
              <Section title="About">
                <Body>{m.bio}</Body>
              </Section>
            ) : null}
            {m.skills.length ? (
              <Section title="Skills">
                <Body>{m.skills.join(', ')}</Body>
              </Section>
            ) : null}
            {m.photos.length ? (
              <Section title="Photos">
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
                  {m.photos.map((p) => (
                    <Image key={p.id} source={{ uri: p.url }} style={{ width: '32%', aspectRatio: 1, borderRadius: radius.sm }} contentFit="cover" />
                  ))}
                </View>
              </Section>
            ) : null}
            <ReportLink onPress={() => reportContent('profile', m.id)} />
          </>
        );
      }}
    </DetailScreen>
  );
}
