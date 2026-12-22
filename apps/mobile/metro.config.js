const { getSentryExpoConfig } = require('@sentry/react-native/metro');

// Expo's default config plus the IDs Sentry uses to match a bundle to its source map.
module.exports = getSentryExpoConfig(__dirname);
