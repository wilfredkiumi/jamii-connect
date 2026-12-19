import type { ExpoConfig } from 'expo/config';

const config: ExpoConfig = {
  name: 'Join Jamii',
  slug: 'join-jamii',
  // Published under the Vumi Central Expo account, alongside the Vumi Central apps.
  owner: process.env.EXPO_OWNER ?? 'vumicentral',
  version: '1.0.0',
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
  ],
  experiments: {
    typedRoutes: true,
    reactCompiler: true,
  },
  extra: {
    apiUrl: process.env.EXPO_PUBLIC_API_URL ?? 'https://joinjamii.com',
  },
};

export default config;
