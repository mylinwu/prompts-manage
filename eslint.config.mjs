import { dirname } from 'path';
import { fileURLToPath } from 'url';
import { FlatCompat } from '@eslint/eslintrc';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const compat = new FlatCompat({
  baseDirectory: __dirname
});

const eslintConfig = [
  ...compat.extends('next/core-web-vitals', 'next/typescript', 'prettier'),
  {
    ignores: ['node_modules/**', '.next/**', 'out/**', 'build/**', 'next-env.d.ts']
  },
  {
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': 'on',
      'react-hooks/exhaustive-deps': 'on',
      '@typescript-eslint/no-unused-expressions': 'on'
    }
  },
  {
    files: ['prettier.config.*'],
    rules: {
      'import/no-anonymous-default-export': 'on'
    }
  }
];

export default eslintConfig;
