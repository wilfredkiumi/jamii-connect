import type { ConnectionWithProfile, ProfileWithStats } from '@jamii/types';
import { ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES, getCountryFlag } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, SectionList, Text, View } from 'react-native';

import { CountrySelect } from '@/components/country-select';
import { Avatar, Button, Card, CenteredMessage, Loading, Segmented, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { place } from '@/lib/format';
import { useInvite } from '@/lib/invite';
import { colours, space, type } from '@/lib/theme';

type Item =
  | { kind: 'member'; p: MemberResult }
  | { kind: 'request'; c: ConnectionWithProfile }
  | { kind: 'sent'; c: ConnectionWithProfile }
  | { kind: 'connection'; c: ConnectionWithProfile };
type Section = { key: string; title: string; data: Item[] };

type MemberResult = {
  id: string;
  full_name: string | null;
  avatar_url: string | null;
  location: string | null;
  country: string | null;
  profession: string | null;
  heritage_countries?: string[];
};

/** "Engineer · London, United Kingdom · From 🇰🇪 Kenya" */
const memberLine = (p: MemberResult) =>
  [p.profession, place(p.location, p.country), p.heritage_countries?.length ? `From ${p.heritage_countries.map((c) => `${getCountryFlag(c)} ${c}`).join(', ')}` : null]
    .filter(Boolean)
    .join(' · ');

function PersonRow({ name, avatar, line, onPress, children }: { name: string | null; avatar: string | null; line: string; onPress: () => void; children?: React.ReactNode }) {
  return (
    <Card onPress={onPress}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar uri={avatar} name={name} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={type.heading}>{name ?? 'Jamii member'}</Text>
          {line ? <Text style={type.small}>{line}</Text> : null}
        </View>
      </View>
      {children}
    </Card>
  );
}

export default function Connections() {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [livesIn, setLivesIn] = useState('');
  const [from, setFrom] = useState('');
  const [view, setView] = useState<'members' | 'mine'>('members');
  const invite = useInvite();
  const q = search.trim();
  const filtering = q.length >= 2 || Boolean(livesIn) || Boolean(from);
  const me = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const connections = useQuery({ queryKey: ['connections'], queryFn: () => unwrap(api.listConnections<ConnectionWithProfile>()) });
  // With no search or filters this is "suggested": the API ranks people who share
  // the member's country of origin and country of residence first.
  const people = useQuery({
    queryKey: ['members', q.length >= 2 ? q : '', livesIn, from],
    queryFn: () =>
      unwrap(
        api.searchUsers<MemberResult>({
          limit: 50,
          ...(q.length >= 2 ? { q } : {}),
          ...(livesIn ? { country: livesIn } : {}),
          ...(from ? { heritage: from } : {}),
        })
      ),
  });
  const respond = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'accepted' | 'declined' }) => unwrap(api.respondToConnection(id, status)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['connections'] }),
  });
  const withdraw = useMutation({
    mutationFn: (id: string) => unwrap(api.cancelConnection(id)),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['connections'] }),
  });

  if (connections.isPending) return <Loading />;
  if (connections.isError) {
    return <CenteredMessage title="We couldn’t load your connections" body={connections.error.message} action={{ title: 'Try again', onPress: () => connections.refetch() }} />;
  }

  const all = connections.data;
  // Requests waiting on me: pending, and I'm not the one who asked.
  const requests = all.filter((c) => c.status === 'pending' && c.profile.id === c.requester_id);
  // Requests I sent that are still waiting, so I can see and withdraw them.
  const sent = all.filter((c) => c.status === 'pending' && c.profile.id === c.addressee_id);
  const accepted = all.filter((c) => c.status === 'accepted');
  // My own connections narrow by the same search and filters, on the phone.
  const matches = (p: MemberResult) =>
    (!livesIn || p.country === livesIn) &&
    (!from || Boolean(p.heritage_countries?.includes(from))) &&
    (q.length < 2 ||
      [p.full_name, p.profession, p.location, p.country, ...(p.heritage_countries ?? [])].some((v) => v?.toLowerCase().includes(q.toLowerCase())));
  const statusOf = (id: string) => all.find((c) => c.profile.id === id);
  // Everyone but me. Searches include the member themselves, so drop them here.
  const members = (people.data ?? []).filter((p) => p.id !== me.data?.id);
  const missingCountries = me.data && (!me.data.country || !me.data.heritage_countries?.length);

  const sections: Section[] =
    view === 'members'
      ? [{ key: 'members', title: filtering ? 'Matching members' : 'All members', data: members.map((p) => ({ kind: 'member' as const, p })) }]
      : [
          ...(requests.length ? [{ key: 'requests', title: 'Requests', data: requests.filter((c) => matches(c.profile)).map((c) => ({ kind: 'request' as const, c })) }] : []),
          { key: 'mine', title: `Your connections (${accepted.length})`, data: accepted.filter((c) => matches(c.profile)).map((c) => ({ kind: 'connection' as const, c })) },
          ...(sent.length ? [{ key: 'sent', title: `Sent (${sent.length})`, data: sent.filter((c) => matches(c.profile)).map((c) => ({ kind: 'sent' as const, c })) }] : []),
        ];

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => (item.kind === 'member' ? item.p.id : item.c.id)}
      stickySectionHeadersEnabled={false}
      style={{ backgroundColor: colours.paper }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={connections.isRefetching} onRefresh={() => { void connections.refetch(); void people.refetch(); }} tintColor={colours.terracotta} />}
      ListHeaderComponent={
        <View style={{ gap: space.md }}>
          {missingCountries ? (
            <Card onPress={() => router.push('/profile/edit')} style={{ gap: space.xs, borderColor: colours.terracotta, borderWidth: 1 }}>
              <Text style={type.heading}>Find your people</Text>
              <Text style={type.small}>Add where you live and where you’re from, and we’ll show you people who share both first.</Text>
              <Text style={{ color: colours.terracotta, fontWeight: '600', marginTop: space.xs }}>Add your countries</Text>
            </Card>
          ) : null}
          <TextField label="Find members" placeholder="Search by name, job or city" value={search} onChangeText={setSearch} autoCorrect={false} />
          <Segmented
            value={view}
            onChange={setView}
            options={[
              { value: 'members', label: 'All members' },
              { value: 'mine', label: requests.length ? `Connections · ${requests.length} new` : 'Connections' },
            ]}
          />
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <CountrySelect label="Lives in" anyLabel="Lives anywhere" value={livesIn} countries={RESIDENCE_COUNTRIES} onChange={setLivesIn} />
            <CountrySelect label="From" anyLabel="From anywhere" value={from} countries={ORIGIN_COUNTRIES} onChange={setFrom} />
          </View>
          <Card onPress={invite.share} style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: space.md }}>
            <Text style={type.body}>Know someone who should be here?</Text>
            <Text style={{ color: colours.terracotta, fontWeight: '600' }}>Invite</Text>
          </Card>
        </View>
      }
      renderSectionHeader={({ section }) => <Text style={[type.heading, { marginTop: space.lg, marginBottom: space.sm }]}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
      ListEmptyComponent={<CenteredMessage title="No connections yet" body="Search for people from your hometown, university or field." />}
      renderSectionFooter={({ section }) =>
        section.data.length === 0 ? (
          <Text style={type.small}>
            {view === 'members' ? (people.isFetching ? 'Searching…' : filtering ? 'No members match. Try another name or clear a filter.' : 'No other members yet.') : filtering ? 'None of your connections match.' : 'Search for people from your hometown, university or field.'}
          </Text>
        ) : null
      }
      renderItem={({ item }) => {
        if (item.kind === 'member') {
          const p = item.p;
          const row = statusOf(p.id);
          const status = !row ? null : row.status === 'accepted' ? 'Connected' : row.profile.id === row.requester_id ? 'Wants to connect' : 'Request sent';
          return (
            <PersonRow name={p.full_name} avatar={p.avatar_url} line={[memberLine(p), status].filter(Boolean).join(' · ')} onPress={() => router.push(`/members/${p.id}`)} />
          );
        }
        const { c } = item;
        const line = [c.profile.profession, place(c.profile.location, c.profile.country)].filter(Boolean).join(' · ');
        return (
          <PersonRow name={c.profile.full_name} avatar={c.profile.avatar_url} line={line} onPress={() => router.push(`/members/${c.profile.id}`)}>
            {item.kind === 'request' ? (
              <View style={{ gap: space.sm, marginTop: space.md }}>
                {c.message ? <Text style={type.body}>“{c.message}”</Text> : null}
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Button title="Accept" style={{ flex: 1, height: 40 }} onPress={() => respond.mutate({ id: c.id, status: 'accepted' })} />
                  <Button title="Decline" variant="secondary" style={{ flex: 1, height: 40 }} onPress={() => respond.mutate({ id: c.id, status: 'declined' })} />
                </View>
              </View>
            ) : item.kind === 'sent' ? (
              <View style={{ marginTop: space.md }}>
                <Button
                  title="Withdraw request"
                  variant="secondary"
                  style={{ height: 40 }}
                  loading={withdraw.isPending && withdraw.variables === c.id}
                  onPress={() => withdraw.mutate(c.id)}
                />
              </View>
            ) : null}
          </PersonRow>
        );
      }}
    />
  );
}
