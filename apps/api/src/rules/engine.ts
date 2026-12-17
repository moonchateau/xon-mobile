/**
 * Runs an action on the database, in one transaction:
 *   1. lock and load the rows it needs   (load.ts)
 *   2. refuse it if it isn't allowed     (guards.ts)
 *   3. apply the app's own rules         (the reducer in @xon/shared)
 *   4. write back what changed           (persist.ts)
 *
 * The rules are the very same code the app runs in mock mode, so app and server
 * can't disagree; there's no second implementation to keep in sync.
 */
import { and, eq, lte } from 'drizzle-orm';

import { reducer } from '@xon/shared/reducer';

import type { Actor } from '../auth';
import type { Db } from '../db/client';
import { participations } from '../db/schema';
import { Refusal } from '../errors';
import { GUARD } from './guards';
import { LOAD, type Loader, type ServerAction } from './load';
import { persist } from './persist';
import { Slice } from './slice';

async function run(db: Db, action: ServerAction, load: Loader, actor?: Actor, guard?: (s: Slice['state']) => void): Promise<void> {
  await db.transaction(async (tx) => {
    const slice = new Slice(tx);
    await load(slice, action);
    guard?.(slice.state);
    const after = reducer(slice.state, action);
    // The app has one made-up admin; here the log names the real one
    await persist(slice, actor?.role === 'admin' ? { ...after, adminLog: after.adminLog.map((entry) => ({ ...entry, by: actor.name })) } : after);
  });
}

/** Run an action for a caller; throws a `Refusal` when it isn't allowed. */
export function execute(db: Db, action: Exclude<ServerAction, { type: 'AUTO_APPROVE_DUE' }>, actor: Actor): Promise<void> {
  // TypeScript can't see that both lookups belong to the same action type
  const guard = GUARD[action.type] as (s: Slice['state'], a: ServerAction, actor: Actor) => void;
  return run(db, action, LOAD[action.type] as Loader, actor, (s) => guard(s, action, actor));
}

/** Run an action without guards, for the server itself and the parity test. Never with input from a request. */
export function executeTrusted(db: Db, action: ServerAction): Promise<void> {
  return run(db, action, LOAD[action.type] as Loader);
}

/**
 * Approve all work whose 48-hour review window has passed and whose automatic
 * checks are clean. One transaction each, so one failure doesn't hold up the
 * rest. Returns how many were due. index.ts runs this every minute.
 */
export async function runAutoApprove(db: Db): Promise<number> {
  const due = await db
    .select({ id: participations.id })
    .from(participations)
    .where(and(eq(participations.status, 'ditinjau'), lte(participations.autoApproveAt, new Date())));
  for (const { id } of due) {
    // The reducer re-checks status, time and checks on the locked row
    await run(db, { type: 'AUTO_APPROVE_DUE' }, (s) => s.work(id)).catch((e: unknown) => {
      if (!(e instanceof Refusal)) throw e; // cancelled in the meantime: nothing to approve
    });
  }
  return due.length;
}
