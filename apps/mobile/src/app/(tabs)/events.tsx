import type { EventWithOrganizer } from '@jamii/types';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { QueryList } from '@/components/list-screen';
import { Card, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { eventWhen, isPromoted, label, money, place } from '@/lib/format';
import { colours, space, type } from '@/lib/theme';

export function EventCard({ event }: { event: EventWithOrganizer }) {
  return (
    <Card onPress={() => router.push(`/events/${event.id}`)}>
      <Text style={{ color: colours.terracotta, fontWeight: '700', fontSize: 13 }}>{eventWhen(event.start_date)}</Text>
      <Text style={[type.title, { marginTop: space.xs }]}>{event.title}</Text>
      <Text style={[type.small, { marginTop: space.xs }]}>
        {event.is_virtual ? 'Online' : place(event.location, event.country) || 'Location to be confirmed'}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, flexWrap: 'wrap' }}>
        <Chip label={event.is_free ? 'Free' : event.price ? money(event.price, event.currency) : 'Paid'} tone={event.is_free ? 'forest' : 'neutral'} />
        <Chip label={label(event.event_type)} />
        {isPromoted(event.featured_until) ? <Chip label="Featured" tone="gold" /> : null}
        {event.is_attending ? <Chip label="You’re going" tone="terracotta" /> : null}
      </View>
    </Card>
  );
}

export default function Events() {
  return (
    <QueryList
      queryKey={['events']}
      queryFn={() => unwrap(api.listEvents<EventWithOrganizer>())}
      renderItem={(event) => <EventCard event={event} />}
      empty={{ title: 'No upcoming events', body: 'Check back soon, or create one on joinjamii.com.' }}
    />
  );
}
