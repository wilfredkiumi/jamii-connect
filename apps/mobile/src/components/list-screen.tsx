import { useQuery, type QueryKey } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';

import { CenteredMessage, Loading } from '@/components/ui';
import { colours, space } from '@/lib/theme';

/** A pull-to-refresh list backed by one API query, with loading, empty and error states. */
export function QueryList<T extends { id: string }>({
  queryKey,
  queryFn,
  renderItem,
  empty,
  header,
}: {
  queryKey: QueryKey;
  queryFn: () => Promise<T[]>;
  renderItem: (item: T) => ReactElement;
  empty: { title: string; body?: string };
  header?: ReactElement;
}) {
  const query = useQuery({ queryKey, queryFn });

  if (query.isPending) return <Loading />;
  if (query.isError) {
    return (
      <CenteredMessage
        title="We couldn’t load this"
        body={query.error.message}
        action={{ title: 'Try again', onPress: () => query.refetch() }}
      />
    );
  }

  return (
    <FlatList
      data={query.data}
      keyExtractor={(item) => item.id}
      renderItem={({ item }) => renderItem(item)}
      ListHeaderComponent={header}
      ListEmptyComponent={<CenteredMessage title={empty.title} body={empty.body} />}
      ItemSeparatorComponent={() => <View style={{ height: space.md }} />}
      contentContainerStyle={{ padding: space.lg, flexGrow: 1 }}
      style={{ backgroundColor: colours.paper }}
      refreshControl={
        <RefreshControl refreshing={query.isRefetching} onRefresh={() => void query.refetch()} tintColor={colours.terracotta} />
      }
    />
  );
}
