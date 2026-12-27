import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Stack, useSegments } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { AnalyticsPrompt } from '@/components/analytics-prompt';
import { configureAmplify } from '@/lib/amplify';
import { useScreenTracking } from '@/lib/analytics';
import { AuthProvider, useAuth } from '@/lib/auth';
import { registerForPush, useNotificationTaps } from '@/lib/push';
import { initSentry } from '@/lib/sentry';
import { colours } from '@/lib/theme';

initSentry();
configureAmplify();
SplashScreen.preventAutoHideAsync();

function RootStack() {
  const { status } = useAuth();

  useEffect(() => {
    if (status !== 'loading') SplashScreen.hideAsync();
    if (status === 'signedIn') registerForPush();
  }, [status]);
  useNotificationTaps(status === 'signedIn');
  useScreenTracking(status !== 'loading');

  if (status === 'loading') return null;
  const signedIn = status === 'signedIn';

  return (
    <>
      <Stack
        screenOptions={{
          headerTintColor: colours.clay,
          headerStyle: { backgroundColor: colours.white },
          headerTitleStyle: { fontWeight: '600' },
          headerBackButtonDisplayMode: 'minimal',
          // Read by VoiceOver; otherwise it reads the route group name, "(tabs)".
          headerBackTitle: 'Back',
          contentStyle: { backgroundColor: colours.paper },
        }}>
        <Stack.Protected guard={!signedIn}>
          <Stack.Screen name="(auth)" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={signedIn}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="events/[id]" options={{ title: 'Event' }} />
          <Stack.Screen name="jobs/[id]" options={{ title: 'Job' }} />
          <Stack.Screen name="services/[id]" options={{ title: 'Service' }} />
          <Stack.Screen name="members/[id]" options={{ title: 'Member' }} />
          <Stack.Screen name="profile/edit" options={{ title: 'Edit profile', presentation: 'modal' }} />
          <Stack.Screen name="posts/new" options={{ title: 'New post', presentation: 'modal' }} />
          <Stack.Screen name="search" options={{ title: 'Search' }} />
        <Stack.Screen name="blocked" options={{ title: 'Blocked members' }} />
        <Stack.Screen name="verify-phone" options={{ title: 'Verify your number', presentation: 'modal' }} />
          <Stack.Screen name="listings/index" options={{ title: 'My listings' }} />
          <Stack.Screen name="listings/job" options={{ title: 'Post a job', presentation: 'modal' }} />
          <Stack.Screen name="listings/event" options={{ title: 'Create an event', presentation: 'modal' }} />
          <Stack.Screen name="listings/service" options={{ title: 'List a service', presentation: 'modal' }} />
        </Stack.Protected>
      </Stack>
      <AnalyticsPrompt />
    </>
  );
}

/**
 * One status bar for the whole app, styled from the route: light icons on the dark
 * welcome screen, dark everywhere else. A root <StatusBar> overrides imperative
 * setStatusBarStyle calls made by a screen, so the screen can't set this itself.
 */
function AppStatusBar() {
  const segments = useSegments() as string[];
  const onWelcome = segments[0] === '(auth)' && (segments.length === 1 || segments[1] === 'index');
  return <StatusBar style={onWelcome ? 'light' : 'dark'} />;
}

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { staleTime: 60_000, retry: 1 } } })
  );

  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <AppStatusBar />
          <RootStack />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}
