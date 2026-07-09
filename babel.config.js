module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: [
    // Reanimated plugin MUST be listed last.
    'react-native-worklets/plugin',
  ],
};
