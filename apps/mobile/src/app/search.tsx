import Ionicons from '@expo/vector-icons/Ionicons';
import type { EventWithOrganizer, Job, ProfileWithStats, ServiceWithProvider } from '@jamii/types';
import { useQuery } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { FlatList, Text, TextInput, View } from 'react-native';

import { EventCard, JobCard, ServiceCard } from '@/components/cards';
import { Avatar, Card, CenteredMessage, Loading, Segmented } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { place } from '@/lib/format';
import { colours, radius, space, type } from '@/lib/theme';

type Scope = 'people' | 'events' | 'jobs' | 'services';
type Member = { id: string; full_name: string | null; avatar_url: string | null; location: string | null; country: string | null; profession: string | null };
type Result =
  | { scope: 'people'; id: string; item: Member }
  | { scope: 'events'; id: string; item: EventWithOrganizer }
  | { scope: 'jobs'; id: string; item: Job }
  | { scope: 'services'; id: string; item: ServiceWithProvider };

async function runSearch(scope: Scope, q: string): Promise<Result[]> {
  switch (scope) {
    case 'people':
      return (await unwrap(api.searchUsers<Member>(q))).map((item) => ({ scope, id: item.id, item }));
    case 'events':
      return (await unwrap(api.searchEvents<EventWithOrganizer>(q))).map((item) => ({ scope, id: item.id, item }));
    case 'jobs':
      return (await unwrap(api.searchJobs<Job>(q))).map((item) => ({ scope, id: item.id, item }));
    case 'services':
      return (await unwrap(api.searchServices<ServiceWithProvider>(q))).map((item) => ({ scope, id: item.id, item }));
  }
}

const NOUN: Record<Scope, string> = { people: 'members', events: 'events', jobs: 'jobs', services: 'services' };

function MemberRow({ m, isMe }: { m: Member; isMe: boolean }) {
  return (
    <Card onPress={() => router.push(`/members/${m.id}`)}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
        <Avatar uri={m.avatar_url} name={m.full_name} size={48} />
        <View style={{ flex: 1 }}>
          <Text style={type.heading}>
            {m.full_name ?? 'Jamii member'}
            {isMe ? <Text style={type.small}>  (you)</Text> : null}
          </Text>
          <Text style={type.small}>{[m.profession, place(m.location, m.country)].filter(Boolean).join(' · ')}</Text>
        </View>
      </View>
    </Card>
  );
}

/** Search members, events, jobs and services. */
export default function Search() {
  const [scope, setScope] = useState<Scope>('people');
  const [text, setText] = useState('');
  const [q, setQ] = useState('');

  // Wait for a pause in typing before asking the server.
  useEffect(() => {
    const t = setTimeout(() => setQ(text.trim()), 300);
    return () => clearTimeout(t);
  }, [text]);

  const me = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const ready = q.length >= 2;
  const results = useQuery({ queryKey: ['search', scope, q], queryFn: () => runSearch(scope, q), enabled: ready });

  return (
    <View style={{ flex: 1, backgroundColor: colours.paper }}>
      <View style={{ padding: space.lg, gap: space.md, backgroundColor: colours.white, borderBottomWidth: 1, borderBottomColor: colours.clay200 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, borderWidth: 1, borderColor: colours.clay300, borderRadius: radius.pill, paddingHorizontal: space.md, height: 44 }}>
          <Ionicons name="search" size={18} color={colours.clay500} />
          <TextInput
            autoFocus
            value={text}
            onChangeText={setText}
            placeholder="Names, places, roles, events"
            placeholderTextColor={colours.clay400}
            returnKeyType="search"
            clearButtonMode="while-editing"
            accessibilityLabel="Search"
            style={{ flex: 1, fontSize: 16, color: colours.clay }}
          />
        </View>
        <Segmented
          value={scope}
          onChange={setScope}
          options={[
            { value: 'people', label: 'People' },
            { value: 'events', label: 'Events' },
            { value: 'jobs', label: 'Jobs' },
            { value: 'services', label: 'Services' },
          ]}
        />
      </View>
      {!ready ? (
        <CenteredMessage title={`Search ${NOUN[scope]}`} body="Type at least two letters." />
      ) : results.isPending ? (
        <Loading />
      ) : results.isError ? (
        <CenteredMessage title="Search didn’t work" body={results.error.message} action={{ title: 'Try again', onPress: () => results.refetch() }} />
      ) : (
        <FlatList
          data={results.data}
          keyExtractor={(r) => `${r.scope}-${r.id}`}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentContainerStyle={{ padding: space.lg, flexGrow: 1 }}
          ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
          ListEmptyComponent={<CenteredMessage title={`No ${NOUN[scope]} match “${q}”`} body="Try a different word, or another tab." />}
          renderItem={({ item: r }) =>
            r.scope === 'people' ? (
              <MemberRow m={r.item} isMe={r.item.id === me.data?.id} />
            ) : r.scope === 'events' ? (
              <EventCard event={r.item} />
            ) : r.scope === 'jobs' ? (
              <JobCard job={r.item} />
            ) : (
              <ServiceCard service={r.item} />
            )
          }
        />
      )}
    </View>
  );
}
