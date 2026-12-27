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
        // iOS draws the status bar per screen (react-native-screens), so the
        // root <StatusBar> alone can't turn the icons light on welcome.
        statusBarStyle: 'dark',
      }}>
      <Stack.Screen name="index" options={{ headerShown: false, statusBarStyle: 'light' }} />
    </Stack>
  );
}
