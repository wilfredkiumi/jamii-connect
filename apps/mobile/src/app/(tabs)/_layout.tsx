import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import type { ColorValue } from 'react-native';

import { colours } from '@/lib/theme';

type IconName = ComponentProps<typeof Ionicons>['name'];

const icon =
  (outline: IconName, filled: IconName) =>
  ({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) => (
    <Ionicons name={focused ? filled : outline} color={color as string} size={size} />
  );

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
      <Tabs.Screen name="index" options={{ title: 'Home', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: icon('calendar-outline', 'calendar') }} />
      <Tabs.Screen
        name="work"
        options={{ title: 'Jobs & services', tabBarLabel: 'Work', tabBarIcon: icon('briefcase-outline', 'briefcase') }}
      />
      <Tabs.Screen name="connections" options={{ title: 'Connections', tabBarIcon: icon('people-outline', 'people') }} />
      <Tabs.Screen name="me" options={{ title: 'Me', tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
    </Tabs>
  );
}
