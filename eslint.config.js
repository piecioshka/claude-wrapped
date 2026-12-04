import { builtinRules } from 'eslint/use-at-your-own-risk';
import piecioshkaRules from 'eslint-config-piecioshka/parts/rules.js';
import importPlugin from 'eslint-plugin-import';
import jsdoc from 'eslint-plugin-jsdoc';
import jsxA11y from 'eslint-plugin-jsx-a11y';
import prettierRecommended from 'eslint-plugin-prettier/recommended';
import reactHooks from 'eslint-plugin-react-hooks';
import smellsPlugin from 'eslint-plugin-smells';
import todoWithLabel from 'eslint-plugin-todo-with-label';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const TYPESCRIPT_FILES = ['**/*.ts', '**/*.tsx'];
const REACT_FILES = ['**/*.tsx'];

// eslint-config-piecioshka still lists rules that ESLint 10 removed.
const piecioshka = Object.fromEntries(
  Object.entries(piecioshkaRules).filter(([name]) => builtinRules.has(name)),
);

// eslint-plugin-smells exports bare functions, the pre-ESLint 9 rule format.
const smells = {
  rules: Object.fromEntries(
    Object.entries(smellsPlugin.rules).map(([name, create]) => [
      name,
      { meta: { type: 'suggestion', schema: [] }, create },
    ]),
  ),
};

export default [
  {
    ignores: [
      'coverage/',
      'dist/',
      'types/',
      'tmp/',
      '.superpowers/',
      '.playwright-mcp/',
      'playwright-report/',
      'test-results/',
    ],
  },
  {
    files: ['**/*.js', '**/*.cjs', '**/*.mjs', ...TYPESCRIPT_FILES],
    languageOptions: {
      // Optional chaining and nullish coalescing are used throughout.
      ecmaVersion: 2022,
      sourceType: 'module',
      globals: {
        ...globals.browser,
        ...globals.node,
        ...globals.commonjs,
      },
    },
    linterOptions: {
      reportUnusedDisableDirectives: 'off',
    },
    rules: piecioshka,
  },
  {
    files: ['**/*.cjs'],
    languageOptions: { sourceType: 'commonjs' },
  },
  jsdoc.configs['flat/recommended'],
  ...tseslint.configs.recommended.map((config) => ({
    ...config,
    files: TYPESCRIPT_FILES,
  })),
  prettierRecommended,
  {
    plugins: {
      import: importPlugin,
      smells,
      'todo-with-label': todoWithLabel,
    },
    rules: {
      indent: ['error', 2],
      'no-magic-numbers': 'off',
      'default-case': 'off',
      'object-curly-newline': 'off',
      'no-console': 'off',
      'no-undefined': 'off',
      'id-blacklist': 'off',

      camelcase: ['error', { properties: 'never' }],

      'smells/no-switch': 'off',
      'smells/no-complex-switch-case': 'error',
      'smells/no-setinterval': 'off',
      'smells/no-this-assign': 'error',

      'import/first': 'error',
      'import/newline-after-import': 'error',
      'import/no-duplicates': 'error',
      'import/no-extraneous-dependencies': 'error',

      'todo-with-label/has-valid-pattern': 'error',

      // TypeScript already documents parameters and return types.
      'jsdoc/require-jsdoc': 'off',
      'jsdoc/require-param': 'off',
      'jsdoc/require-returns': 'off',
    },
  },
  {
    files: TYPESCRIPT_FILES,
    rules: {
      // Prettier owns indentation; the base rule misfires on JSX.
      indent: 'off',
    },
  },
  { ...reactHooks.configs.flat.recommended, files: REACT_FILES },
  { ...jsxA11y.flatConfigs.recommended, files: REACT_FILES },
  {
    files: REACT_FILES,
    rules: {
      // Wide tables scroll inside a labelled region, and a scrollable region
      // has to take keyboard focus (axe: scrollable-region-focusable).
      'jsx-a11y/no-noninteractive-tabindex': [
        'error',
        {
          tags: [],
          roles: ['tabpanel', 'region'],
          allowExpressionValues: true,
        },
      ],
      // Tables turn into cards on a phone (display: grid), which drops their
      // implicit roles, so cells say role="cell" again. jsx-a11y counts a td
      // as interactive (gridcell) and flags it.
      'jsx-a11y/no-interactive-element-to-noninteractive-role': [
        'error',
        { tr: ['none', 'presentation'], canvas: ['img'], td: ['cell'] },
      ],
    },
  },
];
