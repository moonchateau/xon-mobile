import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import { DB_OPTIONS, MIGRATIONS_DIR } from '../src/db/client';

/** A fresh in-memory Postgres (PGlite) with the real migrations applied. */
export async function createTestDb() {
  const client = new PGlite();
  const db = drizzle({ client, ...DB_OPTIONS });
  await migrate(db, { migrationsFolder: MIGRATIONS_DIR });
  return { db, close: () => client.close() };
}

/**
 * JSON-normalise for comparison: drops `undefined` keys (same as absent) and
 * sorts every array of `{ id }` objects by id, since tables have no row order.
 */
export function normalise<T>(value: T): T {
  return JSON.parse(JSON.stringify(value), (_k, v: unknown) =>
    Array.isArray(v) && v.every((x) => x && typeof x === 'object' && 'id' in x)
      ? [...(v as { id: string }[])].sort((a, b) => a.id.localeCompare(b.id))
      : v,
  ) as T;
}
