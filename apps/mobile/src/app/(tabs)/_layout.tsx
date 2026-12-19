import Ionicons from '@expo/vector-icons/Ionicons';
import { router, Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Alert, Pressable, View, type ColorValue } from 'react-native';

import { colours } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon = (outline: IconName, filled: IconName) =>
  function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return <Ionicons name={focused ? filled : outline} color={color as string} size={size} />;
  };

function HeaderIcon({ name, label, onPress }: { name: IconName; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={8} style={({ pressed }) => ({ padding: 6, opacity: pressed ? 0.5 : 1 })}>
      <Ionicons name={name} size={24} color={colours.clay} />
    </Pressable>
  );
}

/** Search on every tab, plus a + where members can post something. */
const headerActions = (add?: () => void) =>
  function HeaderActions() {
    return (
      <View style={{ flexDirection: 'row', gap: 4, marginRight: 8 }}>
        <HeaderIcon name="search" label="Search" onPress={() => router.push('/search')} />
        {add ? <HeaderIcon name="add-circle-outline" label="Post" onPress={add} /> : null}
      </View>
    );
  };

const postWork = () =>
  Alert.alert('Post to Work', undefined, [
    { text: 'Post a job', onPress: () => router.push('/listings/job') },
    { text: 'List a service', onPress: () => router.push('/listings/service') },
    { text: 'Cancel', style: 'cancel' },
  ]);

/** The five tabs along the bottom of the screen. */
export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colours.terracotta,
        tabBarInactiveTintColor: colours.clay500,
        tabBarStyle: { backgroundColor: colours.white, borderTopColor: colours.clay200 },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
        headerStyle: { backgroundColor: colours.white },
        headerTintColor: colours.clay,
        headerTitleStyle: { fontWeight: '700' },
        sceneStyle: { backgroundColor: colours.paper },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline', 'home'), headerRight: headerActions() }} />
      <Tabs.Screen
        name="events"
        options={{ title: 'Events', tabBarIcon: icon('calendar-outline', 'calendar'), headerRight: headerActions(() => router.push('/listings/event')) }}
      />
      <Tabs.Screen
        name="work"
        options={{ title: 'Jobs & services', tabBarLabel: 'Work', tabBarIcon: icon('briefcase-outline', 'briefcase'), headerRight: headerActions(postWork) }}
      />
      <Tabs.Screen name="connections" options={{ title: 'Connections', tabBarIcon: icon('people-outline', 'people'), headerRight: headerActions() }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
    </Tabs>
  );
}
