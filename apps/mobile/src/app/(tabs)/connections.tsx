import type { ConnectionWithProfile } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, SectionList, Text, View } from 'react-native';

import { Avatar, Button, Card, CenteredMessage, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { place } from '@/lib/format';
import { colours, space, type } from '@/lib/theme';

type Item =
  | { kind: 'member'; p: MemberResult }
  | { kind: 'request'; c: ConnectionWithProfile }
  | { kind: 'sent'; c: ConnectionWithProfile }
  | { kind: 'connection'; c: ConnectionWithProfile };
type Section = { key: string; title: string; data: Item[] };

type MemberResult = { id: string; full_name: string | null; avatar_url: string | null; location: string | null; country: string | null; profession: string | null };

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
  const connections = useQuery({ queryKey: ['connections'], queryFn: () => unwrap(api.listConnections<ConnectionWithProfile>()) });
  const people = useQuery({
    queryKey: ['members', search],
    queryFn: () => unwrap(api.searchUsers<MemberResult>(search)),
    enabled: search.trim().length >= 2,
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
  const searching = search.trim().length >= 2;

  const sections: Section[] = searching
    ? [{ key: 'search', title: 'Members', data: (people.data ?? []).map((p) => ({ kind: 'member' as const, p })) }]
    : [
        ...(requests.length ? [{ key: 'requests', title: 'Requests', data: requests.map((c) => ({ kind: 'request' as const, c })) }] : []),
        { key: 'mine', title: `Your connections (${accepted.length})`, data: accepted.map((c) => ({ kind: 'connection' as const, c })) },
        ...(sent.length ? [{ key: 'sent', title: `Sent (${sent.length})`, data: sent.map((c) => ({ kind: 'sent' as const, c })) }] : []),
      ];

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => (item.kind === 'member' ? item.p.id : item.c.id)}
      stickySectionHeadersEnabled={false}
      style={{ backgroundColor: colours.paper }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={connections.isRefetching} onRefresh={() => void connections.refetch()} tintColor={colours.terracotta} />}
      ListHeaderComponent={
        <TextField label="Find members" placeholder="Search by name, city or profession" value={search} onChangeText={setSearch} autoCorrect={false} />
      }
      renderSectionHeader={({ section }) => <Text style={[type.heading, { marginTop: space.lg, marginBottom: space.sm }]}>{section.title}</Text>}
      ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
      ListEmptyComponent={<CenteredMessage title="No connections yet" body="Search for people from your hometown, university or field." />}
      renderSectionFooter={({ section }) =>
        section.data.length === 0 ? (
          <Text style={type.small}>{searching ? (people.isFetching ? 'Searching…' : 'No members found.') : 'Search for people from your hometown, university or field.'}</Text>
        ) : null
      }
      renderItem={({ item }) => {
        if (item.kind === 'member') {
          const p = item.p;
          return <PersonRow name={p.full_name} avatar={p.avatar_url} line={[p.profession, place(p.location, p.country)].filter(Boolean).join(' · ')} onPress={() => router.push(`/members/${p.id}`)} />;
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
