import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // `generated` contiene artefactos (bundles y capturas), no código fuente.
  globalIgnores(['dist', 'generated']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    rules: {
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]', argsIgnorePattern: '^_' }],
    },
  },
  {
    // Configuración de Vite: corre en Node.
    files: ['vite.config.js'],
    languageOptions: { globals: globals.node },
  },
  {
    // TypeScript: reglas recomendadas (sin tipos) + hooks de React. Los avisos de `any` quedan como advertencia.
    files: ['**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.recommended,
      reactHooks.configs.flat.recommended,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'warn',
      // 6 componentes de gobernanza conservan `@ts-nocheck` (quitarlo destapa ~135 errores de tipos en cada uno).
      '@typescript-eslint/ban-ts-comment': 'warn',
      // Reglas de React Compiler: describen patrones del proyecto (cargar datos en efectos, refs como argumento de hooks)
      // que no son fallos de ejecución. Quedan como advertencia; la migración a ese estilo es aparte.
      'react-hooks/set-state-in-effect': 'warn',
      'react-hooks/refs': 'warn',
      'react-hooks/immutability': 'warn',
      'react-hooks/preserve-manual-memoization': 'warn',
      'react-hooks/static-components': 'warn',
      '@typescript-eslint/no-unused-vars': ['error', { varsIgnorePattern: '^_', argsIgnorePattern: '^_' }],
    },
  },
])
