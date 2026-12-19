import type { ReactNode } from 'react';
import { RefreshControl, ScrollView, Text, View } from 'react-native';

import { Button, CenteredMessage, Loading } from '@/components/ui';
import { colours, space, type } from '@/lib/theme';

/** Shared layout for event, job, service and member pages. */
export function DetailScreen({
  query,
  children,
}: {
  query: { isPending: boolean; isError: boolean; error: Error | null; isRefetching: boolean; refetch: () => unknown };
  children: () => ReactNode;
}) {
  if (query.isPending) return <Loading />;
  if (query.isError) {
    return <CenteredMessage title="We couldn’t load this" body={query.error?.message} action={{ title: 'Try again', onPress: () => query.refetch() }} />;
  }
  return (
    <ScrollView
      style={{ backgroundColor: colours.paper }}
      contentContainerStyle={{ padding: space.lg, gap: space.lg, paddingBottom: space.xxl * 2 }}
      refreshControl={<RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colours.terracotta} />}>
      {children()}
    </ScrollView>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <View style={{ gap: space.sm }}>
      <Text style={type.heading}>{title}</Text>
      {children}
    </View>
  );
}

export function Body({ children }: { children: string }) {
  return <Text style={type.body}>{children}</Text>;
}

export function ReportLink({ onPress }: { onPress: () => void }) {
  return <Button title="Report" variant="ghost" onPress={onPress} style={{ alignSelf: 'center', height: 36 }} />;
}
