import { Stack } from 'expo-router';

import { colours } from '@/lib/theme';

export default function AuthLayout() {
  return (
    <Stack
      screenOptions={{
        headerTintColor: colours.clay,
        headerShadowVisible: false,
        headerStyle: { backgroundColor: colours.paper },
        headerBackButtonDisplayMode: 'minimal',
        headerTitle: '',
        contentStyle: { backgroundColor: colours.paper },
      }}>
      <Stack.Screen name="index" options={{ headerShown: false }} />
    </Stack>
  );
}
