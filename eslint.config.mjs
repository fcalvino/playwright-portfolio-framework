import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import playwright from 'eslint-plugin-playwright';

export default tseslint.config(
  { ignores: ['node_modules/**', 'playwright-report/**', 'test-results/**', 'blob-report/**', 'all-blob-reports/**'] },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ...playwright.configs['flat/recommended'],
    files: ['tests/**/*.ts', 'fixtures/**/*.ts', 'pages/**/*.ts'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/no-force-option': 'error',
      'playwright/no-raw-locators': 'error',
      'playwright/no-networkidle': 'error',
      'playwright/no-page-pause': 'error',
      'playwright/no-focused-test': 'error',
      'playwright/no-skipped-test': 'warn',
      'playwright/prefer-web-first-assertions': 'error',
      // Page-object assertion helpers are named expect*; count them as assertions.
      'playwright/expect-expect': ['error', { assertFunctionPatterns: ['(^|\\.)expect[A-Z]\\w*$'] }],
    },
  },
  {
    // Specs must import test/expect from the local fixtures, not from Playwright directly.
    files: ['tests/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', {
        paths: [{ name: '@playwright/test', message: "Import { test, expect } from '../../fixtures' or '../../fixtures/api'." }],
      }],
    },
  },
);
