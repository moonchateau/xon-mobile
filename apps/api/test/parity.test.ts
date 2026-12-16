/**
 * Plays the app's parity scenario (every action, all edge cases; see
 * apps/mobile/scripts/parity) twice: through the reducer on a full in-memory
 * state, and through the engine on the database. After every step the whole
 * database must equal the app's state. Catches an action that loads too few rows
 * or a change that isn't written back.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';

import type { Action } from '@xon/shared/actions';
import { reducer, seed } from '@xon/shared/reducer';

// @ts-expect-error plain JavaScript, shared with the app's parity script
import { SCENARIO } from '../../mobile/scripts/parity/scenario.mjs';
import { readState, writeState } from '../src/db/state';
import { executeTrusted, runAutoApprove } from '../src/rules/engine';
import { LOAD, type ServerAction } from '../src/rules/load';
import { comparable, createTestDb } from './helpers';

type Step = Action | { advanceHours: number };

describe('engine parity with the app reducer', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  beforeAll(async () => {
    t = await createTestDb();
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-13T03:30:00.000Z') });
  });
  afterAll(async () => {
    vi.useRealTimers();
    await t.close();
  });

  it('ends every step of the scenario in the same state', { timeout: 300_000 }, async () => {
    let state = seed();
    const { auth: _auth, ...data } = state;
    await writeState(t.db, data);

    const covered = new Set<string>();
    let sameDay = true;
    for (const [i, step] of (SCENARIO as Step[]).entries()) {
      if ('advanceHours' in step) {
        vi.setSystemTime(Date.now() + step.advanceHours * 3_600_000);
        sameDay = false;
        continue;
      }
      if (step.type === 'RESET') break;
      state = reducer(state, step);
      if (!(step.type in LOAD)) continue; // session and demo controls: nothing on the server

      if (step.type === 'AUTO_APPROVE_DUE') await runAutoApprove(t.db);
      else await executeTrusted(t.db, step as ServerAction);
      covered.add(step.type);

      const { auth: _a, ...expected } = state;
      const actual = await readState(t.db);
      if (!sameDay) {
        // Missions start over each day on the server; the app's mock never gets there
        expected.dailies = [];
        actual.dailies = [];
      }
      expect(comparable(actual), `after step ${i}: ${JSON.stringify(step).slice(0, 120)}`).toEqual(comparable(expected));
    }

    expect([...covered].sort()).toEqual(Object.keys(LOAD).sort());
  });
});
