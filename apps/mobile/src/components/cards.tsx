import type { EventWithOrganizer, Job, ServiceWithProvider } from '@jamii/types';
import { router } from 'expo-router';
import { Text, View } from 'react-native';

import { Card, Chip } from '@/components/ui';
import { ago, eventWhen, isPromoted, label, money, place } from '@/lib/format';
import { colours, space, type } from '@/lib/theme';

/** List cards shared by the tabs and search. */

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

export function JobCard({ job }: { job: Job }) {
  const salary =
    job.salary_min && job.salary_max
      ? `${money(job.salary_min, job.currency)} to ${money(job.salary_max, job.currency)}`
      : job.salary_min
        ? `From ${money(job.salary_min, job.currency)}`
        : null;
  return (
    <Card onPress={() => router.push(`/jobs/${job.id}`)}>
      <Text style={type.title}>{job.title}</Text>
      <Text style={[type.body, { marginTop: 2 }]}>{job.company}</Text>
      <Text style={[type.small, { marginTop: space.xs }]}>
        {[place(job.location, job.country), salary, ago(job.created_at)].filter(Boolean).join(' · ')}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, flexWrap: 'wrap' }}>
        <Chip label={label(job.job_type)} />
        <Chip label={label(job.work_type)} />
        {job.visa_sponsorship ? <Chip label="Visa sponsorship" tone="forest" /> : null}
        {isPromoted(job.featured_until) ? <Chip label="Featured" tone="gold" /> : null}
      </View>
    </Card>
  );
}

export function ServiceCard({ service }: { service: ServiceWithProvider }) {
  return (
    <Card onPress={() => router.push(`/services/${service.id}`)}>
      <Text style={{ color: colours.terracotta, fontWeight: '700', fontSize: 13 }}>{service.category}</Text>
      <Text style={[type.title, { marginTop: space.xs }]}>{service.service_name}</Text>
      <Text style={[type.small, { marginTop: space.xs }]} numberOfLines={2}>
        {service.description}
      </Text>
      <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.md, flexWrap: 'wrap' }}>
        {service.location ? <Chip label={place(service.location, service.country)} /> : null}
        {service.is_verified ? <Chip label="Verified" tone="forest" /> : null}
        {isPromoted(service.featured_until) ? <Chip label="Featured" tone="gold" /> : null}
      </View>
    </Card>
  );
}
