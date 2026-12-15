/**
 * The demo data must survive seed → database → domain objects unchanged, so the
 * API serves exactly what the app's local store holds today.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { seed } from '@xon/shared/reducer';

import { readState, writeState, type DataState } from '../src/db/state';
import { createTestDb, normalise } from './helpers';

describe('seed round-trip', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let data: DataState;

  beforeAll(async () => {
    t = await createTestDb();
    const { auth: _auth, ...rest } = seed();
    data = rest;
    await writeState(t.db, data);
  });
  afterAll(() => t.close());

  it('reads back every collection exactly as seeded', async () => {
    const back = await readState(t.db);
    const want = normalise(data);
    const got = normalise(back);
    // One assertion per collection gives a readable diff when something drifts.
    for (const key of Object.keys(want) as (keyof DataState)[]) {
      expect(got[key], key).toEqual(want[key]);
    }
    expect(Object.keys(got).sort()).toEqual(Object.keys(want).sort());
  });

  it('seeds non-trivial data', () => {
    expect(Object.keys(data.players).length).toBeGreaterThan(3);
    expect(data.quests.length).toBeGreaterThan(10);
    expect(data.participations.length).toBeGreaterThan(3);
  });

  it('re-seeding replaces everything (no duplicates, no leftovers)', async () => {
    await writeState(t.db, data);
    await writeState(t.db, { ...data, quests: data.quests.slice(0, 3), participations: [], disputes: [], reports: [], invites: [] });
    const back = await readState(t.db);
    expect(back.quests).toHaveLength(3);
    expect(back.participations).toHaveLength(0);
    await writeState(t.db, data);
    expect(normalise(await readState(t.db))).toEqual(normalise(data));
  });
});
