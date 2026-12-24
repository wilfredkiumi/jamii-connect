import type { Job } from '@jamii/types';
import { currencyForCountry, jobCreateSchema } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { Text } from 'react-native';

import { FormScreen, OptionPicker, TagInput, ToggleRow } from '@/components/form';
import { Button, FormError, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { COUNTRIES, CURRENCIES, EXPERIENCE_LEVELS, JOB_TYPES, WORK_TYPES } from '@/lib/listing-options';
import { refreshListings, validate, type FieldErrors } from '@/lib/listings';
import { type } from '@/lib/theme';

type Form = {
  title: string;
  company: string;
  location: string;
  country: string;
  job_type: Job['job_type'];
  work_type: Job['work_type'];
  experience_level: Job['experience_level'];
  salary_min: string;
  salary_max: string;
  currency: string;
  description: string;
  skills: string[];
  application_url: string;
  application_email: string;
  visa_sponsorship: boolean;
  is_diaspora_friendly: boolean;
};

const blank: Form = {
  title: '',
  company: '',
  location: '',
  country: '',
  job_type: 'full-time',
  work_type: 'hybrid',
  experience_level: 'mid',
  salary_min: '',
  salary_max: '',
  currency: 'GBP',
  description: '',
  skills: [],
  application_url: '',
  application_email: '',
  visa_sponsorship: false,
  is_diaspora_friendly: true,
};

const fromJob = (j: Job): Form => ({
  title: j.title,
  company: j.company,
  location: j.location,
  country: j.country,
  job_type: j.job_type,
  work_type: j.work_type,
  experience_level: j.experience_level,
  salary_min: j.salary_min != null ? String(j.salary_min) : '',
  salary_max: j.salary_max != null ? String(j.salary_max) : '',
  currency: j.currency,
  description: j.description,
  skills: j.skills ?? [],
  application_url: j.application_url ?? '',
  application_email: j.application_email ?? '',
  visa_sponsorship: j.visa_sponsorship,
  is_diaspora_friendly: j.is_diaspora_friendly,
});

/** Post a job, or edit one (with ?id=). */
export default function JobFormScreen() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const queryClient = useQueryClient();
  const existing = useQuery({ queryKey: ['job', id], queryFn: () => unwrap(api.getJob<Job>(id!)), enabled: Boolean(id) });
  const [form, setForm] = useState<Form | null>(id ? null : blank);
  const [errors, setErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (existing.data && !form) setForm(fromJob(existing.data));
  }, [existing.data, form]);

  const save = useMutation({
    mutationFn: async (payload: unknown) =>
      unwrap(id ? api.updateListing<Job>('job', id, payload) : api.createJob<Job>(payload)),
    onSuccess: async (job) => {
      await refreshListings(queryClient, 'job', job.id);
      if (id) router.back();
      else router.replace(`/jobs/${job.id}`);
    },
  });

  if (existing.isError) return <FormError message={existing.error.message} />;
  if (!form) return <Loading />;

  const set = <K extends keyof Form>(key: K) => (value: Form[K]) => setForm({ ...form, [key]: value });
  // A new listing takes the currency of the country it's in.
  const setCountry = (country: Form['country']) =>
    setForm({ ...form, country, currency: (!id && currencyForCountry(country)) || form.currency });
  const submit = () => {
    const result = validate(jobCreateSchema, form);
    if ('errors' in result) return setErrors(result.errors);
    setErrors({});
    save.mutate(result.data);
  };

  return (
    <FormScreen>
      <Stack.Screen options={{ title: id ? 'Edit job' : 'Post a job' }} />
      <TextField label="Job title" value={form.title} onChangeText={set('title')} error={errors.title} placeholder="e.g. Senior Accountant" />
      <TextField label="Company" value={form.company} onChangeText={set('company')} error={errors.company} />
      <TextField label="City" value={form.location} onChangeText={set('location')} error={errors.location} placeholder="e.g. Birmingham" />
      <OptionPicker label="Country" options={COUNTRIES} value={form.country} onChange={setCountry} />
      <OptionPicker label="Job type" options={JOB_TYPES} value={form.job_type} onChange={set('job_type')} />
      <OptionPicker label="Where" options={WORK_TYPES} value={form.work_type} onChange={set('work_type')} />
      <OptionPicker label="Experience" options={EXPERIENCE_LEVELS} value={form.experience_level} onChange={set('experience_level')} />
      <TextField
        label="Description"
        value={form.description}
        onChangeText={set('description')}
        error={errors.description}
        multiline
        style={{ height: 160, paddingTop: 12, textAlignVertical: 'top' }}
        placeholder="The role, the team, and what you're looking for"
      />
      <TagInput label="Skills" values={form.skills} onChange={set('skills')} placeholder="e.g. Excel, then press return" />
      <OptionPicker label="Salary currency" options={CURRENCIES} value={form.currency} onChange={set('currency')} />
      <TextField label="Salary from (optional)" value={form.salary_min} onChangeText={set('salary_min')} error={errors.salary_min} keyboardType="number-pad" />
      <TextField label="Salary to (optional)" value={form.salary_max} onChangeText={set('salary_max')} error={errors.salary_max} keyboardType="number-pad" />
      <Text style={type.heading}>How to apply</Text>
      <TextField
        label="Application link"
        value={form.application_url}
        onChangeText={set('application_url')}
        error={errors.application_url}
        autoCapitalize="none"
        keyboardType="url"
        placeholder="https://"
      />
      <TextField
        label="Or application email"
        value={form.application_email}
        onChangeText={set('application_email')}
        error={errors.application_email}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <ToggleRow label="Visa sponsorship" hint="You can sponsor a work visa" value={form.visa_sponsorship} onChange={set('visa_sponsorship')} />
      <ToggleRow label="Diaspora friendly" hint="Open to applicants who are relocating" value={form.is_diaspora_friendly} onChange={set('is_diaspora_friendly')} />
      <FormError message={save.error?.message ?? (Object.keys(errors).length ? 'Check the fields marked above.' : null)} />
      <Button title={id ? 'Save changes' : 'Post job'} onPress={submit} loading={save.isPending} />
    </FormScreen>
  );
}
