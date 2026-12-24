import type { Event } from '@jamii/types';
import { currencyForCountry, eventCreateSchema } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { DateTimeField, FormScreen, OptionPicker, TagInput, ToggleRow } from '@/components/form';
import { Button, FormError, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { COUNTRIES, CURRENCIES, EVENT_TYPES } from '@/lib/listing-options';
import { refreshListings, validate, type FieldErrors } from '@/lib/listings';
import { colours, type } from '@/lib/theme';

type Form = {
  title: string;
  event_type: Event['event_type'];
  start: Date | null;
  end: Date | null;
  is_virtual: boolean;
  location: string;
  country: string;
  description: string;
  is_free: boolean;
  price: string;
  currency: string;
  registration_url: string;
  max_attendees: string;
  tags: string[];
};

const blank: Form = {
  title: '',
  event_type: 'networking',
  start: null,
  end: null,
  is_virtual: false,
  location: '',
  country: '',
  description: '',
  is_free: true,
  price: '',
  currency: 'GBP',
  registration_url: '',
  max_attendees: '',
  tags: [],
};

const fromEvent = (e: Event): Form => ({
  title: e.title,
  event_type: e.event_type,
  start: new Date(e.start_date),
  end: e.end_date ? new Date(e.end_date) : null,
  is_virtual: e.is_virtual,
  location: e.location ?? '',
  country: e.country ?? '',
  description: e.description,
  is_free: e.is_free,
  price: e.price != null ? String(e.price) : '',
  currency: e.currency,
  registration_url: e.registration_url ?? '',
  max_attendees: e.max_attendees != null ? String(e.max_attendees) : '',
  tags: e.tags ?? [],
});

/** Create an event, or edit one (with ?id=). */
export default function EventFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const existing = useQuery({ queryKey: ['event', id], queryFn: () => unwrap(api.getEvent<Event>(id!)), enabled: Boolean(id) });
  const [form, setForm] = useState<Form | null>(id ? null : blank);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing.data && !form) setForm(fromEvent(existing.data));
  }, [existing.data, form]);

  const save = useMutation({
    mutationFn: async (payload: unknown) =>
      unwrap(id ? api.updateListing<Event>('event', id, payload) : api.createEvent<Event>(payload)),
    onSuccess: async (event) => {
      await refreshListings(queryClient, 'event', event.id);
      if (id) router.back();
      else router.replace(`/events/${event.id}`);
    },
  });

  if (existing.isError) return <FormError message={existing.error.message} />;
  if (!form) return <Loading />;

  const set = <K extends keyof Form>(key: K) => (value: Form[K]) => setForm({ ...form, [key]: value });
  // A new listing takes the currency of the country it's in.
  const setCountry = (country: Form['country']) =>
    setForm({ ...form, country, currency: (!id && currencyForCountry(country)) || form.currency });
  const submit = () => {
    const { start, end, ...rest } = form;
    if (!start) return setErrors({ start_date: 'Choose when it starts' });
    const result = validate(eventCreateSchema, {
      ...rest,
      start_date: start.toISOString(),
      end_date: end ? end.toISOString() : null,
      location: form.is_virtual ? form.location || null : form.location,
      price: form.is_free ? null : form.price,
    });
    if ('errors' in result) return setErrors(result.errors);
    setErrors({});
    save.mutate(result.data);
  };

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Edit event' : 'Create an event' }} />
      <TextField label="Event name" value={form.title} onChangeText={set('title')} error={errors.title} />
      <OptionPicker label="Type" options={EVENT_TYPES} value={form.event_type} onChange={set('event_type')} />
      <DateTimeField label="Starts" value={form.start} onChange={set('start')} minimumDate={id ? undefined : new Date()} />
      {errors.start_date ? <Text style={{ color: colours.terracotta, fontSize: 13 }}>{errors.start_date}</Text> : null}
      <DateTimeField label="Ends" value={form.end} onChange={set('end')} minimumDate={form.start ?? undefined} optional />
      {errors.end_date ? <Text style={{ color: colours.terracotta, fontSize: 13 }}>{errors.end_date}</Text> : null}
      <ToggleRow label="Online event" value={form.is_virtual} onChange={set('is_virtual')} />
      <TextField
        label={form.is_virtual ? 'Where to join (optional)' : 'Venue and address'}
        value={form.location}
        onChangeText={set('location')}
        error={errors.location}
        placeholder={form.is_virtual ? 'e.g. Zoom, link sent on booking' : 'e.g. The Mailbox, Birmingham'}
      />
      {!form.is_virtual ? <OptionPicker label="Country" options={COUNTRIES} value={form.country} onChange={setCountry} /> : null}
      <TextField
        label="About the event"
        value={form.description}
        onChangeText={set('description')}
        error={errors.description}
        multiline
        style={{ height: 140, paddingTop: 12, textAlignVertical: 'top' }}
      />
      <Text style={type.heading}>Tickets</Text>
      <ToggleRow label="Free event" hint={form.is_free ? 'Members RSVP in the app' : 'People book with you on your own site'} value={form.is_free} onChange={set('is_free')} />
      {!form.is_free ? (
        <>
          <OptionPicker label="Currency" options={CURRENCIES} value={form.currency} onChange={set('currency')} />
          <TextField label="Ticket price" value={form.price} onChangeText={set('price')} error={errors.price} keyboardType="decimal-pad" />
        </>
      ) : null}
      <TextField
        label={form.is_free ? 'Booking link (optional)' : 'Booking link'}
        value={form.registration_url}
        onChangeText={set('registration_url')}
        error={errors.registration_url}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://"
      />
      <TextField label="Places available (optional)" value={form.max_attendees} onChangeText={set('max_attendees')} error={errors.max_attendees} keyboardType="number-pad" />
      <TagInput label="Tags (optional)" values={form.tags} onChange={set('tags')} placeholder="e.g. Kenyan, then press return" />
      <FormError message={save.error?.message ?? (Object.keys(errors).length ? 'Check the fields marked above.' : null)} />
      <Button title={id ? 'Save changes' : 'Create event'} onPress={submit} loading={save.isPending} />
    </FormScreen>
  );
}
