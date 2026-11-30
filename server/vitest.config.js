import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    env: { NODE_ENV: 'test', PGLITE_DIR: '', SEED_DEMO: 'false', DATABASE_URL: '' },
    testTimeout: 20000,
    hookTimeout: 30000,
  },
});
