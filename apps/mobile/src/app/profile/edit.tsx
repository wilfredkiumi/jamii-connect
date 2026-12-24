import type { ProfileWithStats } from '@jamii/types';
import { GENDER_OPTIONS, ORIGIN_COUNTRIES, RESIDENCE_COUNTRIES, profileUpdateSchema } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { FormScreen, OptionPicker, TagInput, ToggleRow } from '@/components/form';
import { Avatar, Button, FormError, Loading, TextField } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { validate, type FieldErrors } from '@/lib/listings';
import { useProfilePhoto } from '@/lib/profile-photo';
import { space, type } from '@/lib/theme';

type TextKey =
  | 'full_name'
  | 'profession'
  | 'company'
  | 'education'
  | 'location'
  | 'bio'
  | 'linkedin_url'
  | 'website_url'
  | 'twitter_url'
  | 'whatsapp_number'
  | 'gender_description';

type GenderChoice = (typeof GENDER_OPTIONS)[number]['value'] | 'none';
const GENDER_CHOICES: { value: GenderChoice; label: string }[] = [...GENDER_OPTIONS, { value: 'none', label: 'Prefer not to say' }];

interface Form extends Record<TextKey, string> {
  country: string;
  heritage: string;
  gender: GenderChoice | '';
  skills: string[];
  languages: string[];
  interests: string[];
  is_mentor: boolean;
  is_seeking_mentorship: boolean;
  is_public_profile: boolean;
}

/** Keeps a saved value that isn't in the list (older spellings) so editing never drops it. */
const withCurrent = (list: readonly string[], value: string) => (value && !list.includes(value) ? [value, ...list] : list);

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: space.md }}>
      <Text style={[type.heading, { marginTop: space.sm }]}>{title}</Text>
      {children}
    </View>
  );
}

export default function EditProfile() {
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const [form, setForm] = useState<Form | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const photo = useProfilePhoto(Boolean(profile.data?.avatar_url));

  useEffect(() => {
    if (profile.data && !form) {
      const p = profile.data;
      setForm({
        full_name: p.full_name ?? '',
        profession: p.profession ?? '',
        company: p.company ?? '',
        education: p.education ?? '',
        location: p.location ?? '',
        bio: p.bio ?? '',
        linkedin_url: p.linkedin_url ?? '',
        website_url: p.website_url ?? '',
        twitter_url: p.twitter_url ?? '',
        whatsapp_number: p.whatsapp_number ?? '',
        country: p.country ?? '',
        heritage: p.heritage_countries?.[0] ?? '',
        gender: p.gender ?? '',
        gender_description: p.gender_description ?? '',
        skills: p.skills ?? [],
        languages: p.languages ?? [],
        interests: p.interests ?? [],
        is_mentor: p.is_mentor ?? false,
        is_seeking_mentorship: p.is_seeking_mentorship ?? false,
        is_public_profile: p.is_public_profile ?? true,
      });
    }
  }, [form, profile.data]);

  const save = useMutation({
    mutationFn: (values: Record<string, unknown>) => unwrap(api.updateUserProfile(values)),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['me'] });
      router.back();
    },
  });

  if (!form || !profile.data) return <Loading />;

  const set = <K extends keyof Form>(key: K, value: Form[K]) => setForm({ ...form, [key]: value });
  const text = (key: TextKey, label: string, extra: Partial<React.ComponentProps<typeof TextField>> = {}) => (
    <TextField label={label} value={form[key]} onChangeText={(v) => set(key, v)} error={errors[key]} {...extra} />
  );

  const submit = () => {
    const { heritage, gender, ...rest } = form;
    // The first heritage country is the primary country of origin; keep any others.
    const others = (profile.data.heritage_countries ?? []).slice(1).filter((c) => c !== heritage);
    const values = {
      ...rest,
      ...Object.fromEntries((Object.keys(rest) as (keyof typeof rest)[]).filter((k) => typeof rest[k] === 'string').map((k) => [k, (rest[k] as string).trim() || null])),
      heritage_countries: heritage ? [heritage, ...others] : others,
      gender: gender && gender !== 'none' ? gender : null,
      gender_description: gender === 'self_described' ? rest.gender_description.trim() || null : null,
    };
    const result = validate(profileUpdateSchema, values);
    if ('errors' in result) {
      setErrors({ ...result.errors, heritage: result.errors.heritage_countries });
      return;
    }
    setErrors({});
    save.mutate(result.data);
  };

  return (
    <FormScreen>
      <View style={{ alignItems: 'center', gap: space.xs }}>
        <Pressable onPress={photo.choose} accessibilityRole="button" accessibilityLabel="Change profile photo">
          <Avatar uri={profile.data.avatar_url} name={form.full_name || profile.data.full_name} size={96} />
        </Pressable>
        <Button
          title={photo.busy ? 'Saving photo…' : profile.data.avatar_url ? 'Change photo' : 'Add a photo'}
          variant="ghost"
          onPress={photo.choose}
          loading={photo.busy}
          style={{ height: 36 }}
        />
      </View>

      {text('full_name', 'Full name')}
      {text('profession', 'Profession')}
      {text('company', 'Company')}
      {text('education', 'Education', { placeholder: 'University, college or school' })}
      <OptionPicker label="Gender (optional)" options={GENDER_CHOICES} value={form.gender} onChange={(v) => set('gender', v)} />
      {form.gender === 'self_described' ? text('gender_description', 'Describe your gender', { maxLength: 40 }) : null}
      {text('bio', 'About you', {
        multiline: true,
        style: { height: 120, paddingTop: space.md, textAlignVertical: 'top' },
        placeholder: "What you do, who you'd like to meet",
      })}

      <Section title="Where you live and where you're from">
        {text('location', 'City')}
        <OptionPicker label="Country you live in" options={withCurrent(RESIDENCE_COUNTRIES, form.country)} value={form.country} onChange={(v) => set('country', v)} />
        <OptionPicker label="Country of origin" options={withCurrent(ORIGIN_COUNTRIES, form.heritage)} value={form.heritage} onChange={(v) => set('heritage', v)} />
        {errors.heritage ? <Text style={{ color: '#B91C1C', fontSize: 13 }}>{errors.heritage}</Text> : null}
        <Text style={type.small}>We use these to show you people who share both first.</Text>
      </Section>

      <Section title="Skills and interests">
        <TagInput label="Skills" values={form.skills} onChange={(v) => set('skills', v)} placeholder="Add a skill" />
        <TagInput label="Languages" values={form.languages} onChange={(v) => set('languages', v)} placeholder="Add a language" />
        <TagInput label="Interests" values={form.interests} onChange={(v) => set('interests', v)} placeholder="Add an interest" />
      </Section>

      <Section title="Mentoring">
        <ToggleRow label="Open to mentoring" hint="Members can find you as a mentor" value={form.is_mentor} onChange={(v) => set('is_mentor', v)} />
        <ToggleRow label="Looking for a mentor" value={form.is_seeking_mentorship} onChange={(v) => set('is_seeking_mentorship', v)} />
      </Section>

      <Section title="Links">
        {text('linkedin_url', 'LinkedIn', { placeholder: 'https://linkedin.com/in/…', autoCapitalize: 'none', keyboardType: 'url', autoCorrect: false })}
        {text('website_url', 'Website', { placeholder: 'https://…', autoCapitalize: 'none', keyboardType: 'url', autoCorrect: false })}
        {text('twitter_url', 'X (Twitter)', { placeholder: 'https://x.com/…', autoCapitalize: 'none', keyboardType: 'url', autoCorrect: false })}
        {text('whatsapp_number', 'WhatsApp number', { placeholder: '+1, +44, +49…', keyboardType: 'phone-pad' })}
      </Section>

      <Section title="Privacy">
        <ToggleRow
          label="Public profile"
          hint="Anyone can see your profile on joinjamii.com, signed in or not. Your email and phone are never shown."
          value={form.is_public_profile}
          onChange={(v) => set('is_public_profile', v)}
        />
      </Section>

      <FormError message={save.error?.message ?? (Object.keys(errors).length ? 'Please check the fields above.' : null)} />
      <Button title="Save" onPress={submit} loading={save.isPending} />
    </FormScreen>
  );
}
