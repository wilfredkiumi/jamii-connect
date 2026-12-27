import type { Event, Job, MemberProfile, ProfileWithStats, Service } from '@jamii/types';
import { genderLabel, getCountryFlag } from '@jamii/validation';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, RefreshControl, ScrollView, Switch, Text, View } from 'react-native';
import { Image } from 'expo-image';

import { InviteCard } from '@/components/invite-card';
import { TrustCard } from '@/components/trust-card';
import { Avatar, Button, Card, CenteredMessage, Loading } from '@/components/ui';
import { setAnalyticsConsent, useAnalyticsConsent } from '@/lib/analytics';
import { api, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';
import { isPromoted, place } from '@/lib/format';
import { pickPhoto } from '@/lib/photos';
import { useProfilePhoto } from '@/lib/profile-photo';
import { colours, radius, space, type } from '@/lib/theme';

/** Matches MAX_GALLERY_PHOTOS on the API. */
const MAX_GALLERY_PHOTOS = 12;

type MyListings = { jobs: Job[]; events: Event[]; services: Service[] };

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text style={type.title}>{value}</Text>
      <Text style={type.small}>{label}</Text>
    </View>
  );
}

function Row({ label, onPress, danger }: { label: string; onPress: () => void; danger?: boolean }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => ({ paddingVertical: space.md, opacity: pressed ? 0.6 : 1 })}>
      <Text style={[type.body, { color: danger ? '#B91C1C' : colours.clay, fontWeight: '500' }]}>{label}</Text>
    </Pressable>
  );
}

function AnalyticsRow() {
  const consent = useAnalyticsConsent();
  if (consent === 'off') return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { color: colours.clay, fontWeight: '500' }]}>Share app usage</Text>
        <Text style={type.small}>Helps us see which screens people find useful.</Text>
      </View>
      <Switch
        value={consent === 'granted'}
        onValueChange={(on) => setAnalyticsConsent(on ? 'granted' : 'denied')}
        trackColor={{ true: colours.terracotta }}
        accessibilityLabel="Share app usage"
      />
    </View>
  );
}

function NewsRow() {
  const queryClient = useQueryClient();
  // Per member, so a shared phone never shows someone else's choice.
  const queryKey = ['news-emails', useAuth().member?.sub];
  const news = useQuery({ queryKey, queryFn: () => unwrap(api.getNewsEmails()) });
  const save = useMutation({
    mutationFn: (on: boolean) => unwrap(api.saveNewsEmails(on, 'settings_app')),
    onSuccess: (data) => queryClient.setQueryData(queryKey, data),
    onError: (error) => Alert.alert('Not saved', error.message),
  });
  if (!news.data) return null;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.sm }}>
      <View style={{ flex: 1 }}>
        <Text style={[type.body, { color: colours.clay, fontWeight: '500' }]}>News and offers by email</Text>
        <Text style={type.small}>What’s new on Join Jamii, and our offers.</Text>
      </View>
      <Switch
        value={save.isPending ? save.variables : news.data.subscribed}
        onValueChange={(on) => save.mutate(on)}
        disabled={save.isPending}
        trackColor={{ true: colours.terracotta }}
        accessibilityLabel="News and offers by email"
      />
    </View>
  );
}

export default function Me() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const listings = useQuery({ queryKey: ['my-listings'], queryFn: () => unwrap(api.listMyListings<MyListings>()) });

  const photo = useProfilePhoto(Boolean(profile.data?.avatar_url));
  const gallery = useQuery({
    queryKey: ['my-photos', profile.data?.id],
    enabled: Boolean(profile.data?.id),
    queryFn: async () => (await unwrap(api.getMember<MemberProfile>(profile.data!.id))).photos,
  });

  const addPhoto = useMutation({
    mutationFn: async (source: 'camera' | 'library') => {
      const picked = await pickPhoto({ source });
      if (!picked) return null;
      return unwrap(api.addGalleryPhoto({ uri: picked.uri }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-photos'] }),
    onError: (error) => Alert.alert('Photo not added', error.message),
  });

  const removePhoto = useMutation({
    mutationFn: (id: string) => unwrap(api.deletePhoto(id)),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['my-photos'] }),
    onError: (error) => Alert.alert('Photo not deleted', error.message),
  });

  const chooseGalleryPhoto = () =>
    Alert.alert('Add a photo', undefined, [
      { text: 'Take a photo', onPress: () => addPhoto.mutate('camera') },
      { text: 'Choose from library', onPress: () => addPhoto.mutate('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const confirmRemovePhoto = (id: string) =>
    Alert.alert('Delete this photo?', 'It will be removed from your profile.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => removePhoto.mutate(id) },
    ]);

  const confirmDelete = () =>
    Alert.alert(
      'Delete your account?',
      'This permanently erases your profile, posts, photos and listings, on the app and on joinjamii.com. It can’t be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete account',
          style: 'destructive',
          onPress: async () => {
            try {
              await auth.deleteAccount();
            } catch (error) {
              Alert.alert('Account not deleted', error instanceof Error ? error.message : 'Please try again.');
            }
          },
        },
      ]
    );

  if (profile.isPending) return <Loading />;
  if (profile.isError) {
    return <CenteredMessage title="We couldn’t load your profile" body={profile.error.message} action={{ title: 'Try again', onPress: () => profile.refetch() }} />;
  }

  const me = profile.data;
  const all = listings.data;
  const counts = all ? { jobs: all.jobs.length, events: all.events.length, services: all.services.length } : null;
  const listingTotal = counts ? counts.jobs + counts.events + counts.services : 0;
  const featured = all
    ? [...all.jobs, ...all.events, ...all.services].filter((l) => isPromoted(l.featured_until)).length
    : 0;

  return (
    <ScrollView
      style={{ backgroundColor: colours.paper }}
      contentContainerStyle={{ padding: space.lg, gap: space.lg }}
      refreshControl={<RefreshControl refreshing={profile.isRefetching} onRefresh={() => { profile.refetch(); listings.refetch(); gallery.refetch(); queryClient.invalidateQueries({ queryKey: ['trust'] }); }} tintColor={colours.terracotta} />}>
      <Card style={{ alignItems: 'center', gap: space.sm }}>
        <Pressable onPress={photo.choose} accessibilityRole="button" accessibilityLabel="Change profile photo">
          <Avatar uri={me.avatar_url} name={me.full_name} size={96} />
        </Pressable>
        <Button title={photo.busy ? 'Saving photo…' : me.avatar_url ? 'Change photo' : 'Add a photo'} variant="ghost" onPress={photo.choose} loading={photo.busy} style={{ height: 36 }} />
        <Text style={type.title}>{me.full_name ?? auth.member?.email}</Text>
        {me.profession || me.location ? (
          <Text style={type.small}>{[me.profession, place(me.location, me.country)].filter(Boolean).join(' · ')}</Text>
        ) : null}
        {me.heritage_countries?.length ? (
          <Text style={type.small}>From {me.heritage_countries.map((c) => `${getCountryFlag(c)} ${c}`).join(', ')}</Text>
        ) : null}
        {genderLabel(me.gender, me.gender_description) ? <Text style={type.small}>{genderLabel(me.gender, me.gender_description)}</Text> : null}
        {me.bio ? <Text style={[type.body, { textAlign: 'center' }]}>{me.bio}</Text> : null}
        <View style={{ flexDirection: 'row', marginTop: space.md, alignSelf: 'stretch' }}>
          <Stat value={me.connection_count} label="Connections" />
          <Stat value={me.posts_count} label="Posts" />
          <Stat value={me.events_attended} label="Events" />
        </View>
        <Button title="Edit profile" variant="secondary" onPress={() => router.push('/profile/edit')} style={{ alignSelf: 'stretch', marginTop: space.md }} />
      </Card>

      <InviteCard />

      <TrustCard />

      <Card style={{ gap: space.md }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.heading}>My photos</Text>
          {(gallery.data?.filter((p) => !p.post_id).length ?? 0) < MAX_GALLERY_PHOTOS ? (
            <Pressable onPress={chooseGalleryPhoto} disabled={addPhoto.isPending} accessibilityRole="button">
              <Text style={{ color: colours.terracotta, fontWeight: '600' }}>{addPhoto.isPending ? 'Adding…' : 'Add photo'}</Text>
            </Pressable>
          ) : null}
        </View>
        {gallery.data?.length ? (
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {gallery.data.map((p) => (
              <Pressable
                key={p.id}
                onLongPress={() => confirmRemovePhoto(p.id)}
                onPress={() => confirmRemovePhoto(p.id)}
                accessibilityLabel="Photo. Tap to delete"
                style={{ width: '32%', aspectRatio: 1 }}>
                <Image source={{ uri: p.url }} style={{ width: '100%', height: '100%', borderRadius: radius.sm }} contentFit="cover" />
              </Pressable>
            ))}
          </View>
        ) : (
          <Text style={type.small}>{gallery.isPending ? 'Loading…' : 'Add photos so people can get to know you. They show on your profile.'}</Text>
        )}
        {gallery.data?.length ? <Text style={type.small}>Tap a photo to delete it. Photos from your posts show here too, and deleting one removes it from the post.</Text> : null}
      </Card>

      <Card onPress={() => router.push('/listings')} style={{ gap: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text style={type.heading}>My listings</Text>
          <Text style={{ color: colours.terracotta, fontWeight: '600' }}>Manage</Text>
        </View>
        <Text style={type.small}>
          {!counts
            ? 'Jobs, events and services you post'
            : listingTotal === 0
              ? 'Post a job, an event or your services'
              : [
                  counts.jobs ? `${counts.jobs} job${counts.jobs === 1 ? '' : 's'}` : null,
                  counts.events ? `${counts.events} event${counts.events === 1 ? '' : 's'}` : null,
                  counts.services ? `${counts.services} service${counts.services === 1 ? '' : 's'}` : null,
                  featured ? `${featured} featured` : null,
                ]
                  .filter(Boolean)
                  .join(' · ')}
        </Text>
      </Card>

      <Card style={{ paddingVertical: space.sm }}>
        <NewsRow />
        <AnalyticsRow />
        <Row label="Blocked members" onPress={() => router.push('/blocked')} />
        <Row label="Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/privacy`)} />
        <Row label="Terms" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/terms`)} />
        <Row label="Contact support" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/contact`)} />
        <Row label="Sign out" onPress={() => auth.signOut()} />
        <Row label="Delete account" onPress={confirmDelete} danger />
      </Card>
    </ScrollView>
  );
}
