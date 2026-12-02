import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import eslintConfigPrettier from 'eslint-config-prettier/flat';

export default [
	{ ignores: ['dist'] },
	js.configs.recommended,
	{
		files: ['**/*.{js,jsx}'],
		plugins: { 'react-hooks': reactHooks },
		languageOptions: {
			ecmaVersion: 'latest',
			sourceType: 'module',
			globals: globals.browser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		rules: {
			'no-unused-vars': ['error', { argsIgnorePattern: '^_', ignoreRestSiblings: true }],
			'no-console': ['warn', { allow: ['error'] }],
			'no-unreachable': 'error',
			eqeqeq: ['error', 'always'],
			'prefer-const': 'error',
			'react-hooks/rules-of-hooks': 'error',
			'react-hooks/exhaustive-deps': 'warn',
		},
	},
	eslintConfigPrettier,
];
