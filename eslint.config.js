// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const prettierConfig = require('eslint-config-prettier');

module.exports = defineConfig([
  expoConfig,
  prettierConfig,
  {
    // React Compiler is off (app.json) while the reader settles; keep its rules as hints.
    rules: {
      'react-hooks/refs': 'off',
      'react-hooks/purity': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
  { ignores: ['src/features/pdf/generated/*', 'dist/*', 'android/*', 'ios/*'] },
]);
