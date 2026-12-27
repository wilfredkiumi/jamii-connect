import type { MemberProfile, ProfileWithStats } from '@jamii/types';
import { genderLabel } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { Alert, Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Avatar, Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { place } from '@/lib/format';
import { confirmBlock, reportContent } from '@/lib/report';
import { radius, space, type } from '@/lib/theme';

const firstName = (name: string | null) => name?.trim().split(/\s+/)[0] || 'them';

export default function Member() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['member', id], queryFn: () => unwrap(api.getMember<MemberProfile>(id)) });
  const me = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const isMe = me.data?.id === id;
  const vouchStatus = useQuery({ queryKey: ['vouch', id], enabled: Boolean(me.data) && !isMe, queryFn: () => unwrap(api.getVouchStatus(id)) });
  const vouch = useMutation({
    mutationFn: () => unwrap(api.vouchFor(id)),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['vouch', id] });
      Alert.alert('Thanks for vouching', 'Their account is now unlocked.');
    },
    onError: (error) => Alert.alert('Vouch not saved', error.message),
  });
  const blockStatus = useQuery({ queryKey: ['block', id], enabled: Boolean(me.data) && !isMe, queryFn: () => unwrap(api.getBlockStatus(id)) });
  const afterBlockChange = () => {
    queryClient.invalidateQueries({ queryKey: ['block', id] });
    queryClient.invalidateQueries({ queryKey: ['member', id] });
    queryClient.invalidateQueries({ queryKey: ['posts'] });
    queryClient.invalidateQueries({ queryKey: ['connections'] });
    queryClient.invalidateQueries({ queryKey: ['blocked'] });
  };
  const unblock = useMutation({
    mutationFn: () => unwrap(api.unblockMember(id)),
    onSuccess: afterBlockChange,
    onError: (error) => Alert.alert('Not unblocked', error.message),
  });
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
              {genderLabel(m.gender, m.gender_description) ? <Text style={type.small}>{genderLabel(m.gender, m.gender_description)}</Text> : null}
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap', justifyContent: 'center' }}>
                {m.heritage_countries.map((c) => (
                  <Chip key={c} label={c} tone="gold" />
                ))}
                {m.is_mentor ? <Chip label="Mentor" tone="forest" /> : null}
              </View>
            </View>
            {isMe ? (
              <Button title="Edit your profile" onPress={() => router.push('/profile/edit')} />
            ) : blockStatus.data?.blocked ? (
              <>
                <Text style={[type.small, { textAlign: 'center' }]}>You blocked {firstName(m.full_name)}. You won’t see each other’s posts.</Text>
                <Button title="Unblock" variant="secondary" loading={unblock.isPending} onPress={() => unblock.mutate()} />
              </>
            ) : (
              <Button title={label} disabled={Boolean(status)} loading={connect.isPending} onPress={() => connect.mutate()} />
            )}
            {vouchStatus.data?.vouched_by_me ? (
              <Text style={[type.small, { textAlign: 'center', color: '#15803D' }]}>You vouched for {firstName(m.full_name)}</Text>
            ) : vouchStatus.data?.member_limited && vouchStatus.data.can_vouch ? (
              <Button
                title={`I know ${firstName(m.full_name)}, vouch`}
                variant="secondary"
                loading={vouch.isPending}
                onPress={() =>
                  Alert.alert(
                    `Vouch for ${firstName(m.full_name)}?`,
                    'New members can’t post until someone who knows them vouches. Only vouch for people you know are part of the diaspora community.',
                    [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Vouch', onPress: () => vouch.mutate() },
                    ]
                  )
                }
              />
            ) : null}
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
            {isMe ? null : (
              <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
                <ReportLink onPress={() => reportContent('profile', m.id)} />
                {blockStatus.data && !blockStatus.data.blocked ? (
                  <Button
                    title="Block"
                    variant="ghost"
                    onPress={() => confirmBlock(m.id, m.full_name, afterBlockChange)}
                    style={{ alignSelf: 'center', height: 36 }}
                  />
                ) : null}
              </View>
            )}
          </>
        );
      }}
    </DetailScreen>
  );
}
