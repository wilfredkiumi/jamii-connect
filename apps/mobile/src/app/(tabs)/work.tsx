import type { Job, ServiceWithProvider } from '@jamii/types';
import { router } from 'expo-router';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { QueryList } from '@/components/list-screen';
import { Card, Chip, Segmented } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { ago, isPromoted, label, money, place } from '@/lib/format';
import { colours, space, type } from '@/lib/theme';

function JobCard({ job }: { job: Job }) {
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

function ServiceCard({ service }: { service: ServiceWithProvider }) {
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

export default function Work() {
  const [tab, setTab] = useState<'jobs' | 'services'>('jobs');
  const header = (
    <View style={{ marginBottom: space.lg }}>
      <Segmented
        value={tab}
        onChange={setTab}
        options={[
          { value: 'jobs', label: 'Jobs' },
          { value: 'services', label: 'Services' },
        ]}
      />
    </View>
  );

  return tab === 'jobs' ? (
    <QueryList
      key="jobs"
      queryKey={['jobs']}
      queryFn={() => unwrap(api.listJobs<Job>())}
      renderItem={(job) => <JobCard job={job} />}
      header={header}
      empty={{ title: 'No jobs right now', body: 'New roles are posted every week.' }}
    />
  ) : (
    <QueryList
      key="services"
      queryKey={['services']}
      queryFn={() => unwrap(api.listServices<ServiceWithProvider>())}
      renderItem={(service) => <ServiceCard service={service} />}
      header={header}
      empty={{ title: 'No services yet', body: 'Run a business? List it on joinjamii.com.' }}
    />
  );
}
