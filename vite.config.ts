import { defineConfig } from 'vitest/config';

const base = process.env.VITE_BASE || './';

export default defineConfig({
  base,
  worker: {
    format: 'es',
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    cssCodeSplit: true,
    minify: true,
  },
  server: {
    port: 5173,
    open: false,
  },
  test: {
    environment: 'happy-dom',
    setupFiles: ['tests/setup.ts'],
    include: ['tests/unit/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/core/**/*.ts', 'src/utils/**/*.ts'],
    },
  },
});
