const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

/**
 * Metro configuration (bare React Native — Expo'siz).
 * https://reactnative.dev/docs/metro
 */
const config = {};

module.exports = mergeConfig(getDefaultConfig(__dirname), config);
