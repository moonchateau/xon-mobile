import { existsSync } from 'node:fs';

import { defineConfig } from 'drizzle-kit';

if (existsSync('.env')) process.loadEnvFile('.env');

export default defineConfig({
  dialect: 'postgresql',
  schema: './src/db/schema.ts',
  out: './drizzle',
  casing: 'snake_case',
  // Only `drizzle-kit studio` connects; `generate` works without a database.
  dbCredentials: { url: process.env.DATABASE_URL ?? 'postgres://localhost:5432/xon' },
  strict: true,
});
