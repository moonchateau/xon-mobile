import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import { migrate } from 'drizzle-orm/pglite/migrator';

import { DB_OPTIONS, MIGRATIONS_DIR } from '../src/db/client';
import type { DataState } from '../src/db/state';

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

/**
 * App state in a form two runs can be compared in: object keys sorted, lists in a
 * fixed order, and without the ids that each side makes up for itself.
 */
export function comparable(state: DataState): Record<string, unknown> {
  const madeUpIds = ['notifs', 'adminLog', 'brandTx', 'withdrawals', 'reports', 'invites'];
  const plain = JSON.parse(JSON.stringify(state)) as Record<string, unknown>;
  return Object.fromEntries(
    Object.entries(plain).map(([key, value]) => {
      if (!Array.isArray(value)) return [key, sortKeys(value)];
      const rows = value.map((r: Record<string, unknown>) => {
        const { id, ...rest } = r;
        return sortKeys(madeUpIds.includes(key) ? rest : { id, ...rest });
      });
      return [key, rows.map((r) => JSON.stringify(r)).sort().map((r) => JSON.parse(r) as unknown)];
    }),
  );
}

function sortKeys(v: unknown): unknown {
  if (Array.isArray(v)) return v.map(sortKeys);
  if (v === null || typeof v !== 'object') return v;
  return Object.fromEntries(
    Object.entries(v)
      .sort(([a], [b]) => (a < b ? -1 : 1))
      .map(([k, x]) => [k, sortKeys(x)]),
  );
}

/** What the app sends to publish a quest from the "Ulasan Google Maps" template. */
export const newQuestBody = () => ({
  status: 'aktif' as 'aktif' | 'draf',
  title: 'Tulis Ulasan Jujur di Google Maps',
  goal: 'Menambah ulasan asli di Google Maps toko',
  category: 'ulasan' as const,
  description: 'Kunjungi toko kami, coba produknya, lalu tulis ulasan jujur di Google Maps disertai foto.',
  location: 'Kopi Senja Pulogadung',
  online: false,
  mapPos: { x: 50, y: 40 },
  radius: 150,
  distanceKm: 2.4,
  minLevel: 'bronze' as const,
  difficulty: 'mudah' as const,
  durationMin: 30,
  startDate: '2026-12-13T02:00:00.000Z',
  endDate: '2026-12-27T02:00:00.000Z',
  slots: 20,
  reward: 30_000,
  requirements: ['Punya akun Google aktif'],
  objectives: ['Kunjungi toko & beli produk', 'Foto produk di lokasi', 'Kirim tautan ulasan'],
  proof: { photo: true, video: false, gps: true, text: false, link: true },
  proofExample: 'Foto produk di dalam toko + tautan ulasan yang sudah tayang.',
});

export const proofBody = () => ({
  photos: [{ name: 'foto-1.jpg', ts: '2026-12-13T03:40:00.000Z', gps: '-6.1944, 106.8890' }],
  video: null,
  text: '',
  link: 'instagram.com/p/abc',
  gps: { ok: true, distM: 38 },
});
