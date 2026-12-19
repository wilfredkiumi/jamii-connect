import type { Event, Job, Service } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Alert, RefreshControl, SectionList, Text, View } from 'react-native';

import { Button, Card, CenteredMessage, Chip, Loading } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { eventWhen, isPromoted } from '@/lib/format';
import { refreshListings, type ListingKind } from '@/lib/listings';
import { colours, space, type } from '@/lib/theme';

type MyListings = { jobs: Job[]; events: Event[]; services: Service[] };

type Row = {
  kind: ListingKind;
  id: string;
  title: string;
  line: string;
  /** Live, paused (closed job or paused service) or past (event already happened). */
  state: 'live' | 'paused' | 'past';
  featuredUntil: string | null;
};

const shortDate = (iso: string) => new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });

function rows(data: MyListings) {
  const now = new Date();
  return [
    {
      title: 'Jobs',
      kind: 'job' as const,
      data: data.jobs.map<Row>((j) => ({ kind: 'job', id: j.id, title: j.title, line: j.company, state: j.is_active ? 'live' : 'paused', featuredUntil: j.featured_until })),
    },
    {
      title: 'Events',
      kind: 'event' as const,
      data: data.events.map<Row>((e) => ({
        kind: 'event',
        id: e.id,
        title: e.title,
        line: `${eventWhen(e.start_date)} · ${e.current_attendees} going`,
        state: new Date(e.start_date) < now ? 'past' : 'live',
        featuredUntil: e.featured_until,
      })),
    },
    {
      title: 'Services',
      kind: 'service' as const,
      data: data.services.map<Row>((s) => ({ kind: 'service', id: s.id, title: s.service_name, line: s.category, state: s.is_active ? 'live' : 'paused', featuredUntil: s.featured_until })),
    },
  ];
}

const PATHS = { job: 'jobs', event: 'events', service: 'services' } as const;
const NOUN = { job: 'job', event: 'event', service: 'service' } as const;

/** Everything the member has posted, with edit, pause and delete. */
export default function MyListingsScreen() {
  const queryClient = useQueryClient();
  const listings = useQuery({ queryKey: ['my-listings'], queryFn: () => unwrap(api.listMyListings<MyListings>()) });

  const change = useMutation({
    mutationFn: async ({ row, action }: { row: Row; action: 'pause' | 'resume' | 'delete' }) => {
      if (action === 'delete') return unwrap(api.deleteListing(row.kind, row.id));
      return unwrap(api.updateListing(row.kind, row.id, { is_active: action === 'resume' }));
    },
    onSuccess: (_data, { row }) => refreshListings(queryClient, row.kind, row.id),
    onError: (error) => Alert.alert('That didn’t work', error.message),
  });

  const confirmDelete = (row: Row) =>
    Alert.alert(`Delete this ${NOUN[row.kind]}?`, `“${row.title}” will be removed from Join Jamii. This can’t be undone.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => change.mutate({ row, action: 'delete' }) },
    ]);

  const openActions = (row: Row) => {
    const pausable = row.kind !== 'event';
    const pauseLabel = row.kind === 'job' ? (row.state === 'live' ? 'Close job' : 'Reopen job') : row.state === 'live' ? 'Pause listing' : 'Show listing again';
    Alert.alert(row.title, undefined, [
      { text: 'View', onPress: () => router.push(`/${PATHS[row.kind]}/${row.id}`) },
      { text: 'Edit', onPress: () => router.push({ pathname: `/listings/${row.kind}`, params: { id: row.id } }) },
      ...(pausable ? [{ text: pauseLabel, onPress: () => change.mutate({ row, action: row.state === 'live' ? 'pause' : 'resume' }) }] : []),
      { text: 'Delete', style: 'destructive' as const, onPress: () => confirmDelete(row) },
      { text: 'Cancel', style: 'cancel' as const },
    ]);
  };

  if (listings.isPending) return <Loading />;
  if (listings.isError) {
    return <CenteredMessage title="We couldn’t load your listings" body={listings.error.message} action={{ title: 'Try again', onPress: () => listings.refetch() }} />;
  }

  const sections = rows(listings.data);
  const total = sections.reduce((n, s) => n + s.data.length, 0);

  return (
    <SectionList
      sections={sections}
      keyExtractor={(row) => `${row.kind}-${row.id}`}
      style={{ backgroundColor: colours.paper }}
      contentContainerStyle={{ padding: space.lg, gap: space.md, flexGrow: 1 }}
      refreshControl={<RefreshControl refreshing={listings.isRefetching} onRefresh={() => void listings.refetch()} tintColor={colours.terracotta} />}
      ListHeaderComponent={
        <View style={{ gap: space.sm, marginBottom: space.md }}>
          <View style={{ flexDirection: 'row', gap: space.sm }}>
            <Button title="Post a job" variant="secondary" onPress={() => router.push('/listings/job')} style={{ flex: 1, paddingHorizontal: space.sm }} />
            <Button title="Add event" variant="secondary" onPress={() => router.push('/listings/event')} style={{ flex: 1, paddingHorizontal: space.sm }} />
          </View>
          <Button title="List a service" variant="secondary" onPress={() => router.push('/listings/service')} />
          {total === 0 ? <Text style={[type.small, { marginTop: space.lg, textAlign: 'center' }]}>You haven’t posted anything yet.</Text> : null}
        </View>
      }
      renderSectionHeader={({ section }) => (section.data.length ? <Text style={[type.heading, { marginTop: space.md }]}>{section.title}</Text> : null)}
      renderItem={({ item }) => (
        <Card onPress={() => openActions(item)}>
          <Text style={type.heading}>{item.title}</Text>
          <Text style={[type.small, { marginTop: 2 }]}>{item.line}</Text>
          <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm, flexWrap: 'wrap' }}>
            <Chip
              label={item.state === 'live' ? 'Live' : item.state === 'past' ? 'Past' : item.kind === 'job' ? 'Closed' : 'Paused'}
              tone={item.state === 'live' ? 'forest' : 'neutral'}
            />
            {isPromoted(item.featuredUntil) ? <Chip label={`Featured until ${shortDate(item.featuredUntil!)}`} tone="gold" /> : null}
          </View>
        </Card>
      )}
      ListFooterComponent={
        total > 0 ? (
          <Text style={[type.small, { marginTop: space.xl, textAlign: 'center' }]}>
            Tap a listing to edit, pause or delete it. To feature one, use My listings on joinjamii.com.
          </Text>
        ) : undefined
      }
    />
  );
}
