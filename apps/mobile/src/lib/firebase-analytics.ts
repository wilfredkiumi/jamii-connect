import {
  getAnalytics,
  logScreenView,
  resetAnalyticsData,
  setAnalyticsCollectionEnabled,
  setConsent,
} from '@react-native-firebase/analytics';

/** Switches Google Analytics on or off. The SDK remembers this between launches. */
export async function setCollection(on: boolean): Promise<void> {
  const analytics = getAnalytics();
  await setConsent(analytics, {
    analytics_storage: on,
    ad_storage: false,
    ad_user_data: false,
    ad_personalization: false,
  });
  await setAnalyticsCollectionEnabled(analytics, on);
}

/** Forgets the random ID Google Analytics gave this install. */
export const forgetInstall = (): Promise<void> => resetAnalyticsData(getAnalytics());

export const sendScreen = (name: string): Promise<void> =>
  logScreenView(getAnalytics(), { screen_name: name, screen_class: name });
