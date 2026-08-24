import { defineConfig } from 'vitest/config';
import path from 'node:path';

export default defineConfig({
  resolve: {
    alias: { '@': path.resolve(__dirname, './src') },
  },
  test: {
    // Default 'node' for library tests (Node's Blob has .text() / Response).
    // Component tests opt into jsdom via a /** @vitest-environment jsdom */
    // pragma at the top of the file.
    environment: 'node',
    globals: true,
    setupFiles: ['./tests/setup.ts'],
    include: [
      'src/**/*.test.ts',
      'src/**/*.test.tsx',
      'tests/**/*.test.ts',
    ],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/lib/**/*.ts', 'src/types/**/*.ts', 'src/components/**/*.tsx', 'src/components/**/*.ts', 'src/app/**/*.tsx'],
      // Two tiers, both set at the number the suite actually achieves today
      // rather than an aspirational one — a gate above the real figure gets
      // disabled the first time it blocks someone, which is how a gate stops
      // meaning anything. Ratchet these up as coverage improves; never down.
      //
      // The global floor previously measured src/lib and src/types only, so
      // roughly half the shipped code sat outside the gate entirely. The
      // per-glob entry keeps the pure logic at the bar it already meets
      // instead of letting it slide toward the UI-inclusive floor.
      thresholds: {
        statements: 70,
        branches: 63,
        functions: 69,
        lines: 73,
        'src/lib/**': {
          statements: 85,
          branches: 82,
          functions: 92,
          lines: 89,
        },
      },
    },
  },
});
