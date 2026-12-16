/**
 * Whole-state load/save between the database and `AppState` (minus `auth`,
 * which is client session state). Used by the seed script, the dev reset and
 * the round-trip test; regular endpoints query only what they need.
 */
import { asc } from 'drizzle-orm';

import { DEMO_PLAYER } from '@xon/shared/mock';
import type {
  AdminLogEntry,
  AppState,
  Brand,
  BrandTx,
  Dispute,
  FraudFlag,
  Invite,
  Notif,
  Participation,
  Player,
  Quest,
  Report,
  SavingTarget,
  Withdrawal,
} from '@xon/shared/types';

import type { Db } from './client';
import { completedToday, loadDailies } from './dailies';
import { fromRow, toRow } from './mappers';
import * as t from './schema';

export type DataState = Omit<AppState, 'auth'>;

/**
 * Delete order respects foreign keys (children first). Every table must appear
 * here, which `writeState` checks so a new table can't be forgotten.
 */
const CHILD_FIRST = [
  t.sessions,
  t.credentials,
  t.otpCodes,
  t.rateLimits,
  t.disputes,
  t.invites,
  t.reports,
  t.participations,
  t.fraudFlags,
  t.withdrawals,
  t.savingTargets,
  t.brandTransactions,
  t.quests,
  t.notifications,
  t.adminLog,
  t.dailyCompletions,
  t.players,
  t.brands,
] as const;

const ALL_TABLES = Object.values(t).filter((v) => typeof v === 'object' && v !== null && Symbol.for('drizzle:IsDrizzleTable') in v);

/** Replace everything in the database with `state`, in one transaction. Logins and sessions are gone afterwards. */
export async function writeState(db: Db, state: DataState): Promise<void> {
  if (ALL_TABLES.length !== CHILD_FIRST.length) throw new Error('state.ts: CHILD_FIRST is missing a table from schema.ts');
  await db.transaction(async (tx) => {
    for (const table of CHILD_FIRST) await tx.delete(table);

    const insert = async <T extends (typeof CHILD_FIRST)[number]>(table: T, rows: object[], extra?: (o: never) => Record<string, unknown>) => {
      if (rows.length === 0) return;
      await tx.insert(table).values(rows.map((r) => toRow(table, r, extra?.(r as never))));
    };

    await insert(t.brands, Object.values(state.brands));
    await insert(t.players, Object.values(state.players));
    await insert(t.quests, state.quests);
    await insert(t.participations, state.participations);
    await insert(t.disputes, state.disputes);
    await insert(t.fraudFlags, state.fraudFlags);
    await insert(t.reports, state.reports);
    await insert(t.invites, state.invites);
    await insert(t.withdrawals, state.withdrawals);
    await insert(
      t.savingTargets,
      Object.entries(state.targets).map(([playerId, target]) => ({ playerId, ...target })),
    );
    // The app keeps one mission list, for the signed-in player: the demo account.
    if (state.players[DEMO_PLAYER]) await insert(t.dailyCompletions, completedToday(DEMO_PLAYER, state.dailies));
    await insert(t.brandTransactions, state.brandTx);
    await insert(t.notifications, state.notifs);
    await insert(t.adminLog, state.adminLog);
  });
}

/**
 * The whole database as app state. Tables have no inherent row order, so every
 * collection comes back sorted by id; endpoints choose their own order. `dailies`
 * are the demo player's, for today.
 */
export async function readState(db: Db): Promise<DataState> {
  const [players, brands, quests, participations, disputes, fraudFlags, reports, invites, withdrawals, targets, dailies, brandTx, notifs, adminLog] = await Promise.all([
    db.select().from(t.players).orderBy(asc(t.players.id)),
    db.select().from(t.brands).orderBy(asc(t.brands.id)),
    db.select().from(t.quests).orderBy(asc(t.quests.id)),
    db.select().from(t.participations).orderBy(asc(t.participations.id)),
    db.select().from(t.disputes).orderBy(asc(t.disputes.id)),
    db.select().from(t.fraudFlags).orderBy(asc(t.fraudFlags.id)),
    db.select().from(t.reports).orderBy(asc(t.reports.id)),
    db.select().from(t.invites).orderBy(asc(t.invites.id)),
    db.select().from(t.withdrawals).orderBy(asc(t.withdrawals.id)),
    db.select().from(t.savingTargets).orderBy(asc(t.savingTargets.playerId)),
    loadDailies(db, DEMO_PLAYER),
    db.select().from(t.brandTransactions).orderBy(asc(t.brandTransactions.id)),
    db.select().from(t.notifications).orderBy(asc(t.notifications.id)),
    db.select().from(t.adminLog).orderBy(asc(t.adminLog.id)),
  ]);

  return {
    players: Object.fromEntries(players.map((r) => [r.id, fromRow<Player>(t.players, r)])),
    brands: Object.fromEntries(brands.map((r) => [r.id, fromRow<Brand>(t.brands, r)])),
    quests: quests.map((r) => fromRow<Quest>(t.quests, r)),
    participations: participations.map((r) => fromRow<Participation>(t.participations, r)),
    disputes: disputes.map((r) => fromRow<Dispute>(t.disputes, r)),
    fraudFlags: fraudFlags.map((r) => fromRow<FraudFlag>(t.fraudFlags, r)),
    reports: reports.map((r) => fromRow<Report>(t.reports, r)),
    invites: invites.map((r) => fromRow<Invite>(t.invites, r)),
    withdrawals: withdrawals.map((r) => fromRow<Withdrawal>(t.withdrawals, r)),
    targets: Object.fromEntries(targets.map((r) => [r.playerId, fromRow<SavingTarget>(t.savingTargets, r, ['playerId'])])),
    dailies,
    brandTx: brandTx.map((r) => fromRow<BrandTx>(t.brandTransactions, r)),
    notifs: notifs.map((r) => fromRow<Notif>(t.notifications, r)),
    adminLog: adminLog.map((r) => fromRow<AdminLogEntry>(t.adminLog, r)),
  };
}
