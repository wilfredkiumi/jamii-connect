import type { Event, Job, ProfileWithStats, Service } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Avatar, Button, Card, CenteredMessage, Loading } from '@/components/ui';
import { api, unwrap } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { API_URL } from '@/lib/config';
import { isPromoted, place } from '@/lib/format';
import { pickPhoto } from '@/lib/photos';
import { colours, space, type } from '@/lib/theme';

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

export default function Me() {
  const auth = useAuth();
  const queryClient = useQueryClient();
  const profile = useQuery({ queryKey: ['me'], queryFn: () => unwrap(api.getUserProfile<ProfileWithStats>()) });
  const listings = useQuery({ queryKey: ['my-listings'], queryFn: () => unwrap(api.listMyListings<MyListings>()) });

  const photo = useMutation({
    mutationFn: async (source: 'camera' | 'library') => {
      const picked = await pickPhoto({ source, square: true });
      if (!picked) return null;
      return unwrap(api.uploadProfilePhoto({ uri: picked.uri }));
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['me'] }),
    onError: (error) => Alert.alert('Photo not saved', error.message),
  });

  const changePhoto = () =>
    Alert.alert('Profile photo', undefined, [
      { text: 'Take a photo', onPress: () => photo.mutate('camera') },
      { text: 'Choose from library', onPress: () => photo.mutate('library') },
      { text: 'Cancel', style: 'cancel' },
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
      refreshControl={<RefreshControl refreshing={profile.isRefetching} onRefresh={() => { profile.refetch(); listings.refetch(); }} tintColor={colours.terracotta} />}>
      <Card style={{ alignItems: 'center', gap: space.sm }}>
        <Pressable onPress={changePhoto} accessibilityRole="button" accessibilityLabel="Change profile photo">
          <Avatar uri={me.avatar_url} name={me.full_name} size={96} />
        </Pressable>
        <Button title={photo.isPending ? 'Uploading…' : 'Change photo'} variant="ghost" onPress={changePhoto} loading={photo.isPending} style={{ height: 36 }} />
        <Text style={type.title}>{me.full_name ?? auth.member?.email}</Text>
        {me.profession || me.location ? (
          <Text style={type.small}>{[me.profession, place(me.location, me.country)].filter(Boolean).join(' · ')}</Text>
        ) : null}
        {me.bio ? <Text style={[type.body, { textAlign: 'center' }]}>{me.bio}</Text> : null}
        <View style={{ flexDirection: 'row', marginTop: space.md, alignSelf: 'stretch' }}>
          <Stat value={me.connection_count} label="Connections" />
          <Stat value={me.posts_count} label="Posts" />
          <Stat value={me.events_attended} label="Events" />
        </View>
        <Button title="Edit profile" variant="secondary" onPress={() => router.push('/profile/edit')} style={{ alignSelf: 'stretch', marginTop: space.md }} />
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
        <Row label="Privacy Policy" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/privacy`)} />
        <Row label="Terms" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/terms`)} />
        <Row label="Contact support" onPress={() => WebBrowser.openBrowserAsync(`${API_URL}/contact`)} />
        <Row label="Sign out" onPress={() => auth.signOut()} />
        <Row label="Delete account" onPress={confirmDelete} danger />
      </Card>
    </ScrollView>
  );
}
