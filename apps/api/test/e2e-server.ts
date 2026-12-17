/**
 * `npm run e2e:server`: the API in development mode on port 3100, for driving the app
 * against it (apps/mobile/scripts/e2e). It uses the PostgreSQL server from apps/api/.env,
 * but its own database `xon_e2e_test`, made anew at each start. `-- --drop` removes it.
 */
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import pg from 'pg';

import { seed } from '@xon/shared/reducer';

import { loadConfig } from '../src/config';
import { connect, MIGRATIONS_DIR } from '../src/db/client';
import { writeState } from '../src/db/state';
import { createDemoLogins } from '../src/login/demo';
import { buildServer } from '../src/server';

const DB_NAME = 'xon_e2e_test';
const PORT = 3100;

const url = new URL(loadConfig().DATABASE_URL);
url.pathname = '/postgres';
const admin = new pg.Client({ connectionString: url.toString() });
await admin.connect();
await admin.query(`DROP DATABASE IF EXISTS ${DB_NAME} WITH (FORCE)`);
if (!process.argv.includes('--drop')) await admin.query(`CREATE DATABASE ${DB_NAME}`);
await admin.end();

if (!process.argv.includes('--drop')) {
  url.pathname = `/${DB_NAME}`;
  const { db } = connect(url.toString());
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  const { auth: _auth, ...data } = seed();
  await writeState(db, data);
  await createDemoLogins(db);
  const app = await buildServer({ db, dev: true, corsOrigins: ['http://localhost:8081', 'http://localhost:8082'], logger: { level: 'warn' } });
  await app.listen({ host: '127.0.0.1', port: PORT });
  console.log(`E2E server on http://localhost:${PORT} (database ${DB_NAME})`);
}
