import type { ProfileWithStats } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';

import { Button, FormError, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { colours, space } from '@/lib/theme';

const FIELDS = [
  { key: 'full_name', label: 'Full name' },
  { key: 'profession', label: 'Profession' },
  { key: 'company', label: 'Company' },
  { key: 'location', label: 'City' },
  { key: 'country', label: 'Country you live in' },
  { key: 'heritage', label: 'Country of origin' },
] as const;

type Form = Record<(typeof FIELDS)[number]['key'] | 'bio', string>;

export default function EditProfile() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const [form, setForm] = useState<Form | null>(null);

  useEffect(() => {
    if (profile.data && !form) {
      const p = profile.data;
      setForm({
        full_name: p.full_name ?? '',
        profession: p.profession ?? '',
        company: p.company ?? '',
        location: p.location ?? '',
        country: p.country ?? '',
        heritage: p.heritage_countries?.[0] ?? '',
        bio: p.bio ?? '',
      });
    }
  }, [form, profile.data]);

  const save = useMutation({
    mutationFn: ({ heritage, ...values }: Form) => {
      // The first heritage country is the primary country of origin; keep any others.
      const others = (profile.data?.heritage_countries ?? []).slice(1).filter((c) => c !== heritage.trim());
      return unwrap(
        api.updateUserProfile({
          ...Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v.trim() || null])),
          heritage_countries: heritage.trim() ? [heritage.trim(), ...others] : others,
        })
      );
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      router.back();
    },
  });

  if (!form) return <Loading />;

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={{ backgroundColor: colours.paper }} contentContainerStyle={{ padding: space.lg, gap: space.lg }} keyboardShouldPersistTaps="handled">
        {FIELDS.map((field) => (
          <TextField key={field.key} label={field.label} value={form[field.key]} onChangeText={(v) => setForm({ ...form, [field.key]: v })} />
        ))}
        <TextField
          label="About you"
          value={form.bio}
          onChangeText={(v) => setForm({ ...form, bio: v })}
          multiline
          style={{ height: 120, paddingTop: space.md, textAlignVertical: 'top' }}
          placeholder="Where you're from, what you do, who you'd like to meet"
        />
        <FormError message={save.error?.message ?? null} />
        <Button title="Save" onPress={() => save.mutate(form)} loading={save.isPending} />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
