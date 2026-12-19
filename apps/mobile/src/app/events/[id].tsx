import type { EventWithOrganizer } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, Share, Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Avatar, Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { API_URL } from '@/lib/config';
import { eventWhen, label, money, place } from '@/lib/format';
import { reportContent } from '@/lib/report';
import { colours, space, type } from '@/lib/theme';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const queryClient = useQueryClient();
  const query = useQuery({ queryKey: ['event', id], queryFn: () => unwrap(api.getEvent<EventWithOrganizer>(id)) });
  const rsvp = useMutation({
    mutationFn: (going: boolean) => unwrap(going ? api.attendEvent(id) : api.leaveEvent(id)),
    onSuccess: (result) => {
      queryClient.setQueryData<EventWithOrganizer>(['event', id], (old) =>
        old ? { ...old, is_attending: result.attending, current_attendees: result.current_attendees } : old
      );
      queryClient.invalidateQueries({ queryKey: ['events'] });
      queryClient.invalidateQueries({ queryKey: ['me'] });
    },
    onError: (error) => Alert.alert('RSVP not saved', error.message),
  });

  return (
    <DetailScreen query={query}>
      {() => {
        const e = query.data!;
        return (
          <>
            <View style={{ gap: space.sm }}>
              <Text style={{ color: colours.terracotta, fontWeight: '700' }}>{eventWhen(e.start_date)}</Text>
              <Text style={type.display}>{e.title}</Text>
              <Text style={type.body}>{e.is_virtual ? 'Online event' : place(e.location, e.country)}</Text>
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                <Chip label={e.is_free ? 'Free' : e.price ? money(e.price, e.currency) : 'Paid'} tone={e.is_free ? 'forest' : 'neutral'} />
                <Chip label={label(e.event_type)} />
              </View>
            </View>
            <View style={{ gap: space.sm }}>
              {(() => {
                const started = new Date(e.start_date) <= new Date();
                const full = e.max_attendees != null && e.current_attendees >= e.max_attendees;
                const going = `${e.current_attendees} going${e.max_attendees ? ` · ${Math.max(e.max_attendees - e.current_attendees, 0)} places left` : ''}`;
                if (e.registration_url) {
                  return <Button title="Book your place" onPress={() => WebBrowser.openBrowserAsync(e.registration_url!)} />;
                }
                if (!e.is_free) return null;
                if (started) return <Text style={type.small}>This event has started.</Text>;
                return (
                  <>
                    <Button
                      title={e.is_attending ? 'You’re going · Cancel RSVP' : full ? 'Event full' : 'I’m going'}
                      variant={e.is_attending ? 'secondary' : 'primary'}
                      disabled={!e.is_attending && full}
                      loading={rsvp.isPending}
                      onPress={() => rsvp.mutate(!e.is_attending)}
                    />
                    <Text style={[type.small, { textAlign: 'center' }]}>{going}</Text>
                  </>
                );
              })()}
              <Button
                title="Share event"
                variant="secondary"
                onPress={() => Share.share({ message: `${e.title} on Join Jamii: ${API_URL}/events/${e.id}` })}
              />
            </View>
            <Section title="About">
              <Body>{e.description}</Body>
            </Section>
            <Section title="Organiser">
              <Pressable onPress={() => router.push(`/members/${e.organizer.id}`)} style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
                <Avatar uri={e.organizer.avatar_url} name={e.organizer.full_name} />
                <Text style={type.heading}>{e.organizer.full_name ?? 'Jamii member'}</Text>
              </Pressable>
            </Section>
            <ReportLink onPress={() => reportContent('event', e.id)} />
          </>
        );
      }}
    </DetailScreen>
  );
}
