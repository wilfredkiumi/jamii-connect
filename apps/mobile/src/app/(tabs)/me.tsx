import type { Event, Job, ProfileWithStats, Service } from '@jamii/types';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { Alert, Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';

import { Avatar, Button, Card, CenteredMessage, Chip, Loading } from '@/components/ui';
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
  const myListings = all
    ? [
        ...all.jobs.map((j) => ({ id: j.id, title: j.title, kind: 'Job', live: j.is_active, until: j.featured_until })),
        ...all.events.map((e) => ({ id: e.id, title: e.title, kind: 'Event', live: true, until: e.featured_until })),
        ...all.services.map((s) => ({ id: s.id, title: s.service_name, kind: 'Service', live: s.is_active, until: s.featured_until })),
      ]
    : [];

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

      <View style={{ gap: space.sm }}>
        <Text style={type.heading}>My listings</Text>
        {myListings.length === 0 ? (
          <Text style={type.small}>Jobs, events and services you post on joinjamii.com show here.</Text>
        ) : (
          myListings.map((l) => (
            <Card key={`${l.kind}-${l.id}`}>
              <Text style={type.small}>{l.kind}</Text>
              <Text style={type.heading}>{l.title}</Text>
              <View style={{ flexDirection: 'row', gap: space.sm, marginTop: space.sm }}>
                <Chip label={l.live ? 'Live' : 'Paused'} tone={l.live ? 'forest' : 'neutral'} />
                {isPromoted(l.until) ? (
                  <Chip label={`Featured until ${new Date(l.until as string).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`} tone="gold" />
                ) : null}
              </View>
            </Card>
          ))
        )}
        <Text style={type.small}>Promote a listing from My listings on joinjamii.com.</Text>
      </View>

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
