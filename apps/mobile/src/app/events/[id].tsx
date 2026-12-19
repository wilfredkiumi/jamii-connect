import type { EventWithOrganizer } from '@jamii/types';
import { useQuery } from '@tanstack/react-query';
import { router, useLocalSearchParams } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Pressable, Share, Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Avatar, Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { API_URL } from '@/lib/config';
import { eventWhen, label, money, place } from '@/lib/format';
import { reportContent } from '@/lib/report';
import { colours, space, type } from '@/lib/theme';

export default function EventDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery({ queryKey: ['event', id], queryFn: () => unwrap(api.getEvent<EventWithOrganizer>(id)) });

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
              {e.registration_url ? <Button title="Book your place" onPress={() => WebBrowser.openBrowserAsync(e.registration_url!)} /> : null}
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
