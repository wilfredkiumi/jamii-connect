import type { ServiceWithProvider } from '@jamii/types';
import { useQuery } from '@tanstack/react-query';
import { useLocalSearchParams } from 'expo-router';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { Text, View } from 'react-native';

import { Body, DetailScreen, ReportLink, Section } from '@/components/detail';
import { Button, Chip } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { money, place } from '@/lib/format';
import { reportContent } from '@/lib/report';
import { colours, space, type } from '@/lib/theme';

export default function ServiceDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const query = useQuery({ queryKey: ['service', id], queryFn: () => unwrap(api.getService<ServiceWithProvider>(id)) });

  return (
    <DetailScreen query={query}>
      {() => {
        const s = query.data!;
        return (
          <>
            <View style={{ gap: space.sm }}>
              <Text style={{ color: colours.terracotta, fontWeight: '700' }}>{s.category}</Text>
              <Text style={type.display}>{s.service_name}</Text>
              {s.location ? <Text style={type.body}>{place(s.location, s.country)}</Text> : null}
              <View style={{ flexDirection: 'row', gap: space.sm, flexWrap: 'wrap' }}>
                {s.pricing_amount ? <Chip label={`${s.pricing_type} · ${money(s.pricing_amount, s.pricing_currency)}`} /> : <Chip label={s.pricing_type} />}
                {s.is_verified ? <Chip label="Verified" tone="forest" /> : null}
              </View>
            </View>
            <View style={{ gap: space.sm }}>
              {s.contact_phone ? <Button title={`Call ${s.contact_phone}`} onPress={() => Linking.openURL(`tel:${s.contact_phone}`)} /> : null}
              {s.contact_email ? <Button title="Email" variant="secondary" onPress={() => Linking.openURL(`mailto:${s.contact_email}`)} /> : null}
              {s.website ? <Button title="Visit website" variant="secondary" onPress={() => WebBrowser.openBrowserAsync(s.website!)} /> : null}
            </View>
            <Section title="About">
              <Body>{s.description}</Body>
            </Section>
            {s.service_area.length ? (
              <Section title="Areas covered">
                <Body>{s.service_area.join(', ')}</Body>
              </Section>
            ) : null}
            <ReportLink onPress={() => reportContent('service', s.id)} />
          </>
        );
      }}
    </DetailScreen>
  );
}
