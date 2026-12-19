import type { Job, ServiceWithProvider } from '@jamii/types';
import { useState } from 'react';
import { View } from 'react-native';

import { JobCard, ServiceCard } from '@/components/cards';
import { QueryList } from '@/components/list-screen';
import { Segmented } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { space } from '@/lib/theme';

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
      empty={{ title: 'No services yet', body: 'Run a business? Tap + to list it.' }}
    />
  );
}
