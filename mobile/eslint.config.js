// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*'],
  },
  {
    rules: {
      // Apostrophes/quotes inside React Native <Text> are plain text, not HTML
      'react/no-unescaped-entities': 'off',
      // Screens sync local selections with live server data in effects (same logic as the website)
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
