import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import reactHooks from 'eslint-plugin-react-hooks';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores(['**/dist', '**/coverage', 'mobile/www', 'mobile/android']),
  js.configs.recommended,
  tseslint.configs.recommended,
  {
    files: ['client/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  {
    files: ['server/**/*.ts', '*.js', 'mobile/**/*.mjs'],
    languageOptions: { globals: globals.node },
  },
  // Last: turns off rules that would fight with Prettier's formatting.
  prettier,
]);
