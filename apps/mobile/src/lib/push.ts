import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { api } from './api';
import { appRoute } from './app-links';
import { API_URL } from './config';

// Show alerts that arrive while the app is open, as banners.
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** The token this phone registered, so sign-out can remove it. */
let registeredToken: string | null = null;

function projectId(): string | undefined {
  return Constants.expoConfig?.extra?.eas?.projectId ?? Constants.easConfig?.projectId;
}

/**
 * Asks for permission (iOS shows its prompt once), gets this phone's Expo push
 * token and registers it with the API. Quietly does nothing on the simulator,
 * the web build, or when the member says no.
 */
export async function registerForPush(): Promise<void> {
  if (Platform.OS === 'web' || !Device.isDevice) return;
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Join Jamii',
        importance: Notifications.AndroidImportance.DEFAULT,
        lightColor: '#C2410C',
      });
    }
    let { status } = await Notifications.getPermissionsAsync();
    if (status !== 'granted') ({ status } = await Notifications.requestPermissionsAsync());
    if (status !== 'granted') return;

    const id = projectId();
    if (!id) {
      console.warn('Push notifications are off: no EAS project id. Run `eas init` in apps/mobile.');
      return;
    }
    const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId: id });
    const { error } = await api.registerDevice(token, Platform.OS === 'ios' ? 'ios' : 'android');
    if (!error) registeredToken = token;
  } catch (error) {
    console.warn('Push registration failed', error);
  }
}

/** Removes this phone before signing out, so the next person on it gets no one else's alerts. */
export async function unregisterForPush(): Promise<void> {
  if (!registeredToken) return;
  const token = registeredToken;
  registeredToken = null;
  await api.unregisterDevice(token).catch(() => undefined);
}

/** Opens the screen (or website page) a notification points at when the member taps it, including from a cold start. */
export const useNotificationTaps: (enabled: boolean) => void =
  // Notifications are native only; the web build (used for quick checks) skips them.
  Platform.OS === 'web' ? () => undefined : useNativeNotificationTaps;

function useNativeNotificationTaps(enabled: boolean) {
  const last = Notifications.useLastNotificationResponse();
  useEffect(() => {
    if (!enabled || !last) return;
    const url = last.notification.request.content.data?.url;
    if (typeof url === 'string' && url.startsWith('/')) {
      const route = appRoute(url);
      if (route) router.push(route as never);
      else WebBrowser.openBrowserAsync(`${API_URL}${url}`).catch(() => undefined);
    }
    Notifications.clearLastNotificationResponse();
  }, [enabled, last]);
}
