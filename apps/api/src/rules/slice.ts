/**
 * The part of the app state one action needs, loaded from the database inside
 * its transaction.
 *
 * Rows an action may change are locked (`SELECT … FOR UPDATE`), so two requests
 * touching the same quest or account run one after the other. Always lock in
 * this order, or two requests could wait for each other forever:
 *   brand → player → quest → participation → everything else
 */
import { and, eq, getTableColumns, inArray, type SQL, type Table } from 'drizzle-orm';

import type { AppState, Brand, BrandTx, Dispute, FraudFlag, Invite, Notif, Participation, Player, Quest, Report, SavingTarget, Withdrawal } from '@xon/shared/types';

import type { Db } from '../db/client';
import { loadDailies } from '../db/dailies';
import { fromRow } from '../db/mappers';
import * as t from '../db/schema';
import { notFound } from '../errors';

const emptyState = (): AppState => ({
  auth: { loggedIn: true, role: null, onboarded: true, playerId: '', brandId: '' },
  players: {},
  brands: {},
  quests: [],
  participations: [],
  disputes: [],
  fraudFlags: [],
  reports: [],
  invites: [],
  withdrawals: [],
  targets: {},
  dailies: [],
  brandTx: [],
  notifs: [],
  adminLog: [],
});

type Lock = 'lock' | 'read';

export class Slice {
  readonly state = emptyState();
  private readonly locked = new Set<object>();

  constructor(readonly tx: Db) {}

  /** Was this object loaded under a row lock? Only those may be written back. */
  isLocked(row: object): boolean {
    return this.locked.has(row);
  }

  private async load<T extends object>(table: Table, where: SQL | undefined, mode: Lock, omit?: string[]): Promise<T[]> {
    const q = this.tx.select().from(table).where(where).$dynamic();
    // Several rows are locked in id order, for the same reason as the order above
    const { id } = getTableColumns(table);
    const rows = (await (mode === 'lock' ? (id ? q.orderBy(id) : q).for('update') : q)).map((r) => fromRow<T>(table, r, omit));
    if (mode === 'lock') for (const r of rows) this.locked.add(r);
    return rows;
  }

  private async one<T extends object>(table: Table, where: SQL, mode: Lock, what: string, id: string): Promise<T> {
    const [row] = await this.load<T>(table, where, mode);
    if (!row) throw notFound(what, id);
    return row;
  }

  /* ---------- Look without loading into the slice (to find related ids before locking) ---------- */

  peekQuest = (id: string) => this.one<Quest>(t.quests, eq(t.quests.id, id), 'read', 'Quest', id);
  peekParticipation = (id: string) => this.one<Participation>(t.participations, eq(t.participations.id, id), 'read', 'Pengerjaan', id);
  peekDispute = (id: string) => this.one<Dispute>(t.disputes, eq(t.disputes.id, id), 'read', 'Sengketa', id);
  peekFraudFlag = (id: string) => this.one<FraudFlag>(t.fraudFlags, eq(t.fraudFlags.id, id), 'read', 'Flag', id);

  /* ---------- Single rows; 404 when missing ---------- */

  async brand(id: string, mode: Lock = 'lock'): Promise<Brand> {
    return (this.state.brands[id] = await this.one<Brand>(t.brands, eq(t.brands.id, id), mode, 'Brand', id));
  }
  async player(id: string, mode: Lock = 'lock'): Promise<Player> {
    return (this.state.players[id] = await this.one<Player>(t.players, eq(t.players.id, id), mode, 'Player', id));
  }
  async quest(id: string): Promise<Quest> {
    const q = await this.one<Quest>(t.quests, eq(t.quests.id, id), 'lock', 'Quest', id);
    this.state.quests.push(q);
    return q;
  }
  async participation(id: string): Promise<Participation> {
    const p = await this.one<Participation>(t.participations, eq(t.participations.id, id), 'lock', 'Pengerjaan', id);
    this.state.participations.push(p);
    return p;
  }
  async dispute(id: string): Promise<void> {
    this.state.disputes.push(await this.one<Dispute>(t.disputes, eq(t.disputes.id, id), 'lock', 'Sengketa', id));
  }
  async fraudFlag(id: string): Promise<void> {
    this.state.fraudFlags.push(await this.one<FraudFlag>(t.fraudFlags, eq(t.fraudFlags.id, id), 'lock', 'Flag', id));
  }
  async notif(id: string): Promise<void> {
    this.state.notifs.push(await this.one<Notif>(t.notifications, eq(t.notifications.id, id), 'lock', 'Notifikasi', id));
  }

  /* ---------- Lists ---------- */

  /** Read-only: they count towards slots, limits and balances. */
  async participations(where: SQL | undefined): Promise<void> {
    this.state.participations.push(...(await this.load<Participation>(t.participations, where, 'read')));
  }
  async questsOf(brandId: string): Promise<void> {
    this.state.quests.push(...(await this.load<Quest>(t.quests, eq(t.quests.brandId, brandId), 'lock')));
  }
  async readQuests(ids: string[]): Promise<void> {
    if (ids.length) this.state.quests.push(...(await this.load<Quest>(t.quests, inArray(t.quests.id, ids), 'read')));
  }
  async readBrands(ids: string[]): Promise<void> {
    if (!ids.length) return;
    for (const b of await this.load<Brand>(t.brands, inArray(t.brands.id, ids), 'read')) this.state.brands[b.id] = b;
  }
  async brandTx(brandId: string): Promise<void> {
    this.state.brandTx.push(...(await this.load<BrandTx>(t.brandTransactions, eq(t.brandTransactions.brandId, brandId), 'read')));
  }
  async withdrawals(playerId: string): Promise<void> {
    this.state.withdrawals.push(...(await this.load<Withdrawal>(t.withdrawals, eq(t.withdrawals.playerId, playerId), 'read')));
  }
  async reports(questId: string): Promise<void> {
    this.state.reports.push(...(await this.load<Report>(t.reports, eq(t.reports.questId, questId), 'lock')));
  }
  async invites(questId: string, playerId?: string): Promise<void> {
    const where = and(eq(t.invites.questId, questId), playerId ? eq(t.invites.playerId, playerId) : undefined);
    this.state.invites.push(...(await this.load<Invite>(t.invites, where, 'lock')));
  }
  async unreadNotifs(role: Notif['role'], to: string): Promise<void> {
    const where = and(eq(t.notifications.role, role), eq(t.notifications.to, to), eq(t.notifications.read, false));
    this.state.notifs.push(...(await this.load<Notif>(t.notifications, where, 'lock')));
  }
  async target(playerId: string): Promise<void> {
    const [row] = await this.load<SavingTarget>(t.savingTargets, eq(t.savingTargets.playerId, playerId), 'lock', ['playerId']);
    if (row) this.state.targets[playerId] = row;
  }

  /**
   * Make `playerId` "the signed-in player": the reducer ticks daily missions for
   * them, and `canTake` answers for them.
   */
  async actAs(playerId: string): Promise<void> {
    this.state.auth.playerId = playerId;
    this.state.dailies = await loadDailies(this.tx, playerId);
  }

  /** A participation with its brand, player and quest, locked in order. */
  async work(pid: string): Promise<void> {
    const p = await this.peekParticipation(pid);
    const q = await this.peekQuest(p.questId);
    await this.brand(q.brandId);
    await this.player(p.playerId);
    await this.quest(q.id);
    await this.participation(pid);
    await this.actAs(p.playerId);
  }

  /** A quest with its brand, locked in order, and everyone working on it. */
  async questAndWork(questId: string): Promise<void> {
    const q = await this.peekQuest(questId);
    await this.brand(q.brandId);
    await this.quest(questId);
    await this.participations(eq(t.participations.questId, questId));
  }
}
