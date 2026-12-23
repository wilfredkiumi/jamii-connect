import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Join Jamii',
  slug: 'join-jamii',
  // Published under the Vumi Central Expo account, alongside the Vumi Central apps.
  owner: process.env.EXPO_OWNER ?? 'vumicentral',
  version: '1.0.0',
  // Over-the-air updates reach only installs with the same app version.
  runtimeVersion: { policy: 'appVersion' },
  updates: { url: 'https://u.expo.dev/b4ed7d61-23a7-4df2-a169-5378fb1608ef' },
  orientation: 'portrait',
  icon: './assets/images/icon.png',
  scheme: 'jamiiapp',
  userInterfaceStyle: 'light',
  ios: {
    bundleIdentifier: 'com.joinjamii.app',
    supportsTablet: false,
    associatedDomains: ['applinks:joinjamii.com'],
    infoPlist: {
      NSCameraUsageDescription: 'Join Jamii uses your camera so you can add a profile photo or share a photo in a post.',
      NSPhotoLibraryUsageDescription: 'Join Jamii uses your photos so you can add a profile photo or share a photo in a post.',
      ITSAppUsesNonExemptEncryption: false,
    },
  },
  android: {
    package: 'com.joinjamii.app',
    // Firebase client config for push notifications. Public, safe to commit.
    googleServicesFile: './google-services.json',
    adaptiveIcon: {
      backgroundColor: '#1C1917',
      foregroundImage: './assets/images/android-icon-foreground.png',
      monochromeImage: './assets/images/android-icon-monochrome.png',
    },
    intentFilters: [
      {
        action: 'VIEW',
        autoVerify: true,
        data: [{ scheme: 'https', host: 'joinjamii.com', pathPrefix: '/events' }],
        category: ['BROWSABLE', 'DEFAULT'],
      },
    ],
    predictiveBackGestureEnabled: false,
  },
  web: {
    output: 'single',
    favicon: './assets/images/favicon.png',
  },
  plugins: [
    'expo-router',
    'expo-secure-store',
    [
      'expo-notifications',
      {
        // Android shows this white-on-transparent mark in the status bar.
        icon: './assets/images/android-icon-monochrome.png',
        color: '#C2410C',
      },
    ],
    [
      'expo-image-picker',
      {
        photosPermission: 'Join Jamii uses your photos so you can add a profile photo or share a photo in a post.',
        cameraPermission: 'Join Jamii uses your camera so you can add a profile photo or share a photo in a post.',
      },
    ],
    [
      'expo-splash-screen',
      {
        backgroundColor: '#1C1917',
        image: './assets/images/splash-icon.png',
        imageWidth: 120,
      },
    ],
    [
      '@sentry/react-native',
      {
        organization: 'vumi-hw',
        project: 'jamii-mobile',
        // Without the token the upload would fail the build, so skip it.
        disableAutoUpload: !process.env.SENTRY_AUTH_TOKEN,
      },
    ],
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://joinjamii.com',
    // @vumicentral/join-jamii on Expo. Not secret. EAS builds and push tokens need it.
    eas: { projectId: 'b4ed7d61-23a7-4df2-a169-5378fb1608ef' },
  },
};

export default config;
