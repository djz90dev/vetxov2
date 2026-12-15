// ESLint 9 usa "flat config" por defecto; el proyecto no tenia ninguna config
// (solo dependencias), por lo que `pnpm lint` fallaba con
// "ESLint couldn't find an eslint.config.(js|mjs|cjs) file".
const tsParser = require('@typescript-eslint/parser');
const tsPlugin = require('@typescript-eslint/eslint-plugin');
const prettierConfig = require('eslint-config-prettier');

module.exports = [
  {
    ignores: ['dist/**', 'coverage/**', 'node_modules/**', 'eslint.config.js'],
  },
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    languageOptions: {
      parser: tsParser,
      parserOptions: {
        sourceType: 'module',
        ecmaVersion: 2022,
      },
    },
    plugins: {
      '@typescript-eslint': tsPlugin,
    },
    rules: {
      // TypeScript ya reporta variables no definidas y tipos; se desactiva la
      // regla base de ESLint para evitar falsos positivos.
      'no-undef': 'off',
      'no-unused-vars': 'off',
      '@typescript-eslint/no-unused-vars': [
        'warn',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // El proyecto usa `any` de forma pragmatica en varios servicios.
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-empty-object-type': 'off',
      '@typescript-eslint/no-require-imports': 'off',
    },
  },
  // Debe ir al final: apaga las reglas de formato que chocan con Prettier.
  prettierConfig,
];
