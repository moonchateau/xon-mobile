import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seed } from '@xon/shared/reducer';
import type { Quest } from '@xon/shared/types';

import { writeState } from '../src/db/state';
import { buildServer } from '../src/server';
import { createTestDb, normalise } from './helpers';

describe('HTTP API', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>;
  const { auth: _auth, ...data } = seed();

  beforeAll(async () => {
    t = await createTestDb();
    await writeState(t.db, data);
    app = await buildServer({ db: t.db });
  });
  afterAll(async () => {
    await app.close();
    await t.close();
  });

  it('GET /health reports the database up', async () => {
    const res = await app.inject({ method: 'GET', url: '/health' });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ ok: true, db: 'up' });
  });

  it('GET /v1/quests returns every published quest, newest first', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/quests' });
    expect(res.statusCode).toBe(200);
    const quests = res.json<Quest[]>();
    expect(normalise(quests)).toEqual(normalise(data.quests.filter((q) => ['aktif', 'selesai', 'takedown'].includes(q.status))));
    const created = quests.map((q) => q.createdAt);
    expect(created).toEqual([...created].sort().reverse());
  });

  it('GET /v1/quests filters by status and brand', async () => {
    const res = await app.inject({ method: 'GET', url: '/v1/quests?status=aktif&brandId=b1' });
    expect(res.statusCode).toBe(200);
    const want = data.quests.filter((q) => q.status === 'aktif' && q.brandId === 'b1');
    expect(want.length).toBeGreaterThan(0);
    expect(normalise(res.json<Quest[]>())).toEqual(normalise(want));
  });

  it('GET /v1/quests/:id returns the quest as the shared type', async () => {
    const q = data.quests[0];
    const res = await app.inject({ method: 'GET', url: `/v1/quests/${q.id}` });
    expect(res.statusCode).toBe(200);
    expect(normalise(res.json())).toEqual(normalise(q));
  });

  it('returns structured errors', async () => {
    const missing = await app.inject({ method: 'GET', url: '/v1/quests/nope' });
    expect(missing.statusCode).toBe(404);
    expect(missing.json()).toMatchObject({ error: { code: 'not_found' } });

    const bad = await app.inject({ method: 'GET', url: '/v1/quests?status=bogus' });
    expect(bad.statusCode).toBe(400);
    expect(bad.json()).toMatchObject({ error: { code: 'bad_request' } });

    const noRoute = await app.inject({ method: 'GET', url: '/v1/nothing' });
    expect(noRoute.statusCode).toBe(404);
  });
});
