import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/**/*.test.ts'],
    // Each file boots its own PGlite (Postgres in WebAssembly), which takes a while
    // and a lot of CPU, so files run one at a time with a generous setup timeout.
    fileParallelism: false,
    hookTimeout: 120_000,
    testTimeout: 30_000,
    env: { TZ: 'Asia/Jakarta' },
  },
});
