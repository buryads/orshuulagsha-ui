import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  esbuild: { jsx: 'automatic' },
  resolve: { alias: { '@': path.resolve(__dirname) } },
  test: { environment: 'node', include: ['app/**/*.test.ts', 'lib/**/*.test.ts', 'components/**/*.test.tsx'] },
});
