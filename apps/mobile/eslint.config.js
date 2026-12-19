// The root ESLint config ignores apps/**, so the mobile app carries its own.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  { ignores: ['dist/**', '.expo/**', 'node_modules/**'] },
  {
    rules: {
      // TypeScript already checks imports, and this rule can't follow expo-notifications' `export *` types.
      'import/namespace': 'off',
      // Edit forms copy loaded data into local state once; keep this visible without failing lint.
      'react-hooks/set-state-in-effect': 'warn',
    },
  },
]);
