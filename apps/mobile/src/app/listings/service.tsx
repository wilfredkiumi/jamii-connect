import type { Service } from '@jamii/types';
import { currencyForCountry, serviceCreateSchema } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { FormScreen, OptionPicker, TagInput } from '@/components/form';
import { Button, FormError, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { COUNTRIES, CURRENCIES, PRICING_TYPES, SERVICE_CATEGORIES } from '@/lib/listing-options';
import { refreshListings, validate, type FieldErrors } from '@/lib/listings';
import { type } from '@/lib/theme';

type PricingType = (typeof PRICING_TYPES)[number]['value'];
type Form = {
  service_name: string;
  category: string;
  description: string;
  location: string;
  country: string;
  service_area: string[];
  pricing_type: PricingType;
  pricing_amount: string;
  pricing_currency: string;
  contact_email: string;
  contact_phone: string;
  website: string;
};

const blank: Form = {
  service_name: '',
  category: '',
  description: '',
  location: '',
  country: '',
  service_area: [],
  pricing_type: 'custom',
  pricing_amount: '',
  pricing_currency: 'GBP',
  contact_email: '',
  contact_phone: '',
  website: '',
};

const fromService = (s: Service): Form => ({
  service_name: s.service_name,
  category: s.category,
  description: s.description,
  location: s.location ?? '',
  country: s.country ?? '',
  service_area: s.service_area ?? [],
  pricing_type: (PRICING_TYPES.some((p) => p.value === s.pricing_type) ? s.pricing_type : 'custom') as PricingType,
  pricing_amount: s.pricing_amount != null ? String(s.pricing_amount) : '',
  pricing_currency: s.pricing_currency,
  contact_email: s.contact_email ?? '',
  contact_phone: s.contact_phone ?? '',
  website: s.website ?? '',
});

/** List a service, or edit one (with ?id=). */
export default function ServiceFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const existing = useQuery({ queryKey: ['service', id], queryFn: () => unwrap(api.getService<Service>(id!)), enabled: Boolean(id) });
  const [form, setForm] = useState<Form | null>(id ? null : blank);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing.data && !form) setForm(fromService(existing.data));
  }, [existing.data, form]);

  const save = useMutation({
    mutationFn: async (payload: unknown) =>
      unwrap(id ? api.updateListing<Service>('service', id, payload) : api.createService<Service>(payload)),
    onSuccess: async (service) => {
      await refreshListings(queryClient, 'service', service.id);
      if (id) router.back();
      else router.replace(`/services/${service.id}`);
    },
  });

  if (existing.isError) return <FormError message={existing.error.message} />;
  if (!form) return <Loading />;

  const set = <K extends keyof Form>(key: K) => (value: Form[K]) => setForm({ ...form, [key]: value });
  // A new listing takes the currency of the country it's in.
  const setCountry = (country: Form['country']) =>
    setForm({ ...form, country, pricing_currency: (!id && currencyForCountry(country)) || form.pricing_currency });
  const submit = () => {
    const result = validate(serviceCreateSchema, form);
    if ('errors' in result) return setErrors(result.errors);
    setErrors({});
    save.mutate(result.data);
  };

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Edit service' : 'List a service' }} />
      <TextField label="Business or service name" value={form.service_name} onChangeText={set('service_name')} error={errors.service_name} />
      <OptionPicker label="Category" options={SERVICE_CATEGORIES} value={form.category} onChange={set('category')} />
      {errors.category ? <Text style={{ color: '#C2410C', fontSize: 13 }}>Choose a category</Text> : null}
      <TextField
        label="What you offer"
        value={form.description}
        onChangeText={set('description')}
        error={errors.description}
        multiline
        style={{ height: 140, paddingTop: 12, textAlignVertical: 'top' }}
      />
      <TextField label="City (optional)" value={form.location} onChangeText={set('location')} error={errors.location} />
      <OptionPicker label="Country" options={COUNTRIES} value={form.country} onChange={setCountry} />
      <TagInput label="Areas you cover (optional)" values={form.service_area} onChange={set('service_area')} placeholder="e.g. West Midlands, then press return" />
      <OptionPicker label="Pricing" options={PRICING_TYPES} value={form.pricing_type} onChange={set('pricing_type')} />
      {form.pricing_type !== 'custom' ? (
        <>
          <OptionPicker label="Currency" options={CURRENCIES} value={form.pricing_currency} onChange={set('pricing_currency')} />
          <TextField label="Price" value={form.pricing_amount} onChangeText={set('pricing_amount')} error={errors.pricing_amount} keyboardType="decimal-pad" />
        </>
      ) : null}
      <Text style={type.heading}>How people reach you</Text>
      <TextField label="Email (optional)" value={form.contact_email} onChangeText={set('contact_email')} error={errors.contact_email} autoCapitalize="none" keyboardType="email-address" />
      <TextField label="Phone (optional)" value={form.contact_phone} onChangeText={set('contact_phone')} error={errors.contact_phone} keyboardType="phone-pad" />
      <TextField label="Website (optional)" value={form.website} onChangeText={set('website')} error={errors.website} autoCapitalize="none" keyboardType="url" placeholder="https://" />
      <FormError message={save.error?.message ?? (Object.keys(errors).length ? 'Check the fields marked above.' : null)} />
      <Button title={id ? 'Save changes' : 'List service'} onPress={submit} loading={save.isPending} />
    </FormScreen>
  );
}
