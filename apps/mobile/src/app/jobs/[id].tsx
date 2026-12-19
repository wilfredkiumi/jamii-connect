import type { JobWithPoster } from '@jamii/types';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { ago, label, place, salaryRange } from '@/lib/format';
import { reportContent } from '@/lib/report';
import { space, type } from '@/lib/theme';

function Bullets({ items }: { items: string[] }) {
  return (
    <View style={{ gap: space.xs }}>
      {items.map((item) => (
        <Text key={item} style={type.body}>
          •  {item}
        </Text>
      ))}
    </View>
  );
}

export default function JobDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery({ queryKey: ['job', id], queryFn: () => unwrap(api.getJob<JobWithPoster>(id, { countView: true })) });

  return (
    <DetailScreen query={query}>
      {() => {
        const j = query.data!;
        const apply = j.application_url
          ? () => WebBrowser.openBrowserAsync(j.application_url!)
          : j.application_email
            ? () => Linking.openURL(`mailto:${j.application_email}?subject=${encodeURIComponent(`Application: ${j.title}`)}`)
            : null;
        return (
          <>
            <View style={{ gap: space.sm }}>
              <Text style={type.display}>{j.title}</Text>
              <Text style={type.heading}>{j.company}</Text>
              <Text style={type.small}>{[place(j.location, j.country), `posted ${ago(j.created_at)}`].join(' · ')}</Text>
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                <Chip label={label(j.job_type)} />
                <Chip label={label(j.work_type)} />
                <Chip label={label(j.experience_level)} />
                {salaryRange(j.salary_min, j.salary_max, j.currency) ? <Chip label={salaryRange(j.salary_min, j.salary_max, j.currency)!} tone="forest" /> : null}
                {j.visa_sponsorship ? <Chip label="Visa sponsorship" tone="forest" /> : null}
              </View>
            </View>
            {apply ? <Button title="Apply" onPress={apply} /> : null}
            <Section title="About the role">
              <Body>{j.description}</Body>
            </Section>
            {j.requirements.length ? (
              <Section title="What you’ll need">
                <Bullets items={j.requirements} />
              </Section>
            ) : null}
            {j.benefits.length ? (
              <Section title="Benefits">
                <Bullets items={j.benefits} />
              </Section>
            ) : null}
            <ReportLink onPress={() => reportContent('job', j.id)} />
          </>
        );
      }}
    </DetailScreen>
  );
}
