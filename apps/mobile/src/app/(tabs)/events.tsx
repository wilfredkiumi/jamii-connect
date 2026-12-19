import type { EventWithOrganizer } from '@jamii/types';

import { EventCard } from '@/components/cards';
import { QueryList } from '@/components/list-screen';
import { api, unwrap } from '@/lib/api';

export default function Events() {
  return (
    <QueryList
      queryKey={['events']}
      queryFn={() => unwrap(api.listEvents<EventWithOrganizer>())}
      renderItem={(event) => <EventCard event={event} />}
      empty={{ title: 'No upcoming events', body: 'Check back soon, or tap + to create one.' }}
    />
  );
}
