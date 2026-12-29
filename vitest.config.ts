import path from 'node:path';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, '.'),
    },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: ['tests/vitest/**/*.test.{ts,tsx}'],
    exclude: ['node_modules', 'dist', 'tests/rules/**'],
    clearMocks: true,
    restoreMocks: true,
  },
});
