/**
 * Write back what the reducer changed. The reducer never mutates: an untouched
 * row is the same object before and after, a changed one is a new object, so
 * comparing references finds exactly the rows to insert, update and delete.
 */
import { eq, type Table } from 'drizzle-orm';
import type { PgColumn } from 'drizzle-orm/pg-core';

import type { AppState } from '@xon/shared/types';

import { completedToday } from '../db/dailies';
import { toRow } from '../db/mappers';
import * as t from '../db/schema';
import { newId } from '../ids';
import type { Slice } from './slice';

type Row = { id: string };
type Collection = {
  table: Table & { id: PgColumn };
  rows: (s: AppState) => Row[];
  /** The reducer makes up these ids and nothing refers to them: replace with a collision-proof one. */
  newIdPrefix?: string;
};

/** Parents before children, for foreign keys. */
const COLLECTIONS: Collection[] = [
  { table: t.brands, rows: (s) => Object.values(s.brands) },
  { table: t.players, rows: (s) => Object.values(s.players) },
  { table: t.quests, rows: (s) => s.quests },
  { table: t.participations, rows: (s) => s.participations },
  { table: t.disputes, rows: (s) => s.disputes },
  { table: t.fraudFlags, rows: (s) => s.fraudFlags },
  { table: t.reports, rows: (s) => s.reports, newIdPrefix: 'r' },
  { table: t.invites, rows: (s) => s.invites, newIdPrefix: 'i' },
  { table: t.withdrawals, rows: (s) => s.withdrawals, newIdPrefix: 'wd' },
  { table: t.brandTransactions, rows: (s) => s.brandTx, newIdPrefix: 'bt' },
  { table: t.notifications, rows: (s) => s.notifs, newIdPrefix: 'n' },
  { table: t.adminLog, rows: (s) => s.adminLog, newIdPrefix: 'al' },
];

export async function persist(slice: Slice, after: AppState): Promise<void> {
  const { tx, state: before } = slice;
  const mustBeLocked = (row: object, what: string) => {
    if (!slice.isLocked(row)) throw new Error(`persist: ${what} changed without being locked; fix its loader in rules/load.ts`);
  };
  const deletes: (() => Promise<unknown>)[] = [];

  for (const { table, rows, newIdPrefix } of COLLECTIONS) {
    const old = new Map(rows(before).map((r) => [r.id, r]));
    const inserts: object[] = [];
    for (const row of rows(after)) {
      const prev = old.get(row.id);
      old.delete(row.id);
      if (prev === row) continue;
      if (!prev) {
        inserts.push(toRow(table, newIdPrefix ? { ...row, id: newId(newIdPrefix) } : row));
        continue;
      }
      mustBeLocked(prev, row.id);
      await tx.update(table).set(toRow(table, row)).where(eq(table.id, row.id));
    }
    if (inserts.length) await tx.insert(table).values(inserts);
    for (const [id, prev] of old) {
      mustBeLocked(prev, id);
      deletes.push(() => tx.delete(table).where(eq(table.id, id)));
    }
  }
  for (const del of deletes.reverse()) await del();

  for (const [playerId, target] of Object.entries(after.targets)) {
    if (before.targets[playerId] === target) continue;
    const row = toRow(t.savingTargets, { playerId, ...target });
    await tx.insert(t.savingTargets).values(row).onConflictDoUpdate({ target: t.savingTargets.playerId, set: row });
  }

  if (after.dailies !== before.dailies) {
    const done = completedToday(after.auth.playerId, after.dailies);
    if (done.length) await tx.insert(t.dailyCompletions).values(done).onConflictDoNothing();
  }
}
