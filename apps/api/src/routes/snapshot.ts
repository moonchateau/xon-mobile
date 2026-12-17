/**
 * GET /v1/state: what the signed-in player or brand may see, in the shape of the
 * app's own state. The app replaces its local data with it after logging in, after
 * each change and now and then, and its screens and selectors work on it unchanged.
 *
 * This file decides what stays on the server. The rule: your own data, what you need
 * of the people and brands you deal with, nothing else. test/snapshot.test.ts checks
 * both sides: the selectors give the same results as on all data, and nothing private
 * of anyone else is in the answer.
 */
import { and, desc, eq, inArray, ne, notInArray, or, sql, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';

import { packageById } from '@xon/shared/mock';
import type { Brand, BrandTx, Dispute, Invite, Notif, Participation, Player, Quest, SavingTarget, Snapshot, Withdrawal } from '@xon/shared/types';

import { anyActorOf } from '../auth';
import type { Db } from '../db/client';
import { loadDailies } from '../db/dailies';
import { fromRow } from '../db/mappers';
import * as t from '../db/schema';
import { Refusal, notFound } from '../errors';

const EMPTY: Snapshot = {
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
};

/* ---------- What others may see ---------- */

/** The public reputation profile a brand sees when it reviews or looks for players. */
const publicPlayer = ({ id, name, city, interests, color, xp, reputation, rating, badges, titleBadge, bio, joined, blocked, kyc }: Player): Player => ({
  id,
  name,
  city,
  interests,
  color,
  xp,
  reputation,
  rating,
  badges,
  ...(titleBadge && { titleBadge }),
  ...(bio && { bio }),
  ...(joined && { joined }),
  ...(blocked && { blocked }),
  kyc: { status: kyc.status },
});

/** Someone else on the same quest, for other players: initials in a coloured circle. */
const passerBy = ({ id, name, color }: Pick<Player, 'id' | 'name' | 'color'>): Player => {
  const [first = '', ...rest] = name.trim().split(/\s+/);
  const last = rest.at(-1);
  return { id, name: last ? `${first} ${last[0]}.` : first, color, city: '', interests: [], xp: 0, reputation: 0, rating: 0, badges: [], kyc: { status: 'belum' } };
};

/** A brand as players see it. */
const publicBrand = ({ id, name, industry, city, color, rating, reputation, package: pkg, firstQuestApproved, totalQuests, bio, website, badBrand, blocked, kyb }: Brand): Brand => ({
  id,
  name,
  industry,
  city,
  color,
  rating,
  reputation,
  package: pkg,
  firstQuestApproved,
  totalQuests,
  ...(bio && { bio }),
  ...(website && { website }),
  ...(badBrand && { badBrand }),
  ...(blocked && { blocked }),
  kyb: { status: kyb.status },
});

/** Somebody else's work: only that it exists (it takes up a slot, or counts as finished). */
const othersWork = (id: string, questId: string, playerId: string, status: 'berjalan' | 'selesai'): Participation => ({
  id,
  questId,
  playerId,
  status,
  progress: [],
  takenAt: new Date(0).toISOString(),
  proof: null,
  checks: null,
  ai: null,
  rejectReason: '',
  attempts: 0,
  review: null,
  brandRating: null,
  paidAt: null,
  xpEarned: 0,
  autoApproveAt: null,
});

const byId = <T extends { id: string }>(rows: T[]): Record<string, T> => Object.fromEntries(rows.map((r) => [r.id, r]));

/* ---------- Queries ---------- */

// Newest first, as the app's reducer keeps its lists; work in the order it was taken.
const questsWhere = async (db: Db, where: SQL | undefined) =>
  (await db.select().from(t.quests).where(where).orderBy(desc(t.quests.createdAt), t.quests.id)).map((r) => fromRow<Quest>(t.quests, r));
const workWhere = async (db: Db, where: SQL) =>
  (await db.select().from(t.participations).where(where).orderBy(t.participations.takenAt, t.participations.id)).map((r) => fromRow<Participation>(t.participations, r));
const disputesOf = async (db: Db, work: Participation[]) =>
  (
    await db
      .select()
      .from(t.disputes)
      .where(inArray(t.disputes.pid, work.filter((p) => p.disputeId).map((p) => p.id)))
      .orderBy(desc(t.disputes.createdAt), t.disputes.id)
  ).map((r) => fromRow<Dispute>(t.disputes, r));
const invitesWhere = async (db: Db, where: SQL) =>
  (await db.select().from(t.invites).where(where).orderBy(desc(t.invites.date), t.invites.id)).map((r) => fromRow<Invite>(t.invites, r));
const inbox = async (db: Db, role: 'player' | 'brand', to: string) =>
  (
    await db
      .select()
      .from(t.notifications)
      .where(and(eq(t.notifications.role, role), eq(t.notifications.to, to)))
      .orderBy(desc(t.notifications.date), t.notifications.id)
  ).map((r) => fromRow<Notif>(t.notifications, r));

/* ---------- Player ---------- */

async function playerSnapshot(db: Db, id: string): Promise<Snapshot> {
  const [row] = await db.select().from(t.players).where(eq(t.players.id, id));
  if (!row) throw notFound('Player', id);
  // How the fraud checks see this player isn't for the player
  const { device: _device, flagged: _flagged, ...me } = fromRow<Player>(t.players, row);

  const work = await workWhere(db, eq(t.participations.playerId, id));
  const invites = await invitesWhere(db, eq(t.invites.playerId, id));
  // Everything on offer, plus what this player worked on or was invited to
  const involved = [...new Set([...work, ...invites].map((x) => x.questId))];
  const open = inArray(t.quests.brandId, db.select({ id: t.brands.id }).from(t.brands).where(sql`${t.brands.blocked} is not true`));
  const quests = (await questsWhere(db, or(and(eq(t.quests.status, 'aktif'), open), inArray(t.quests.id, involved)))).map(({ adminNote: _note, ...q }) => q);

  const others = await db
    .select({ id: t.participations.id, questId: t.participations.questId, playerId: t.participations.playerId, name: t.players.name, color: t.players.color })
    .from(t.participations)
    .innerJoin(t.players, eq(t.players.id, t.participations.playerId))
    .where(
      and(
        ne(t.participations.playerId, id),
        inArray(
          t.participations.questId,
          quests.map((q) => q.id),
        ),
      ),
    )
    .orderBy(t.participations.takenAt, t.participations.id);
  const brands = await db
    .select()
    .from(t.brands)
    .where(inArray(t.brands.id, [...new Set(quests.map((q) => q.brandId))]));

  const withdrawals = await db.select().from(t.withdrawals).where(eq(t.withdrawals.playerId, id)).orderBy(desc(t.withdrawals.date), t.withdrawals.id);
  const [target] = await db.select().from(t.savingTargets).where(eq(t.savingTargets.playerId, id));

  return {
    ...EMPTY,
    players: { ...byId(others.map((o) => passerBy({ ...o, id: o.playerId }))), [id]: me },
    brands: byId(brands.map((r) => publicBrand(fromRow<Brand>(t.brands, r)))),
    quests,
    participations: [...others.map((o) => othersWork(o.id, o.questId, o.playerId, 'berjalan')), ...work],
    disputes: await disputesOf(db, work),
    invites,
    // Why a withdrawal looked suspicious is for the admins
    withdrawals: withdrawals.map((r) => fromRow<Withdrawal>(t.withdrawals, r, ['suspicious'])),
    targets: target ? { [id]: fromRow<SavingTarget>(t.savingTargets, target, ['playerId']) } : {},
    dailies: await loadDailies(db, id),
    notifs: await inbox(db, 'player', id),
  };
}

/* ---------- Brand ---------- */

async function brandSnapshot(db: Db, id: string): Promise<Snapshot> {
  const [row] = await db.select().from(t.brands).where(eq(t.brands.id, id));
  if (!row) throw notFound('Brand', id);
  const { similarTo: _similarTo, ...me } = fromRow<Brand>(t.brands, row);

  const quests = await questsWhere(db, eq(t.quests.brandId, id));
  const questIds = quests.map((q) => q.id);
  const work = await workWhere(db, inArray(t.participations.questId, questIds));

  // Players on its quests; with a package that can search for players, also everyone who can be found
  const known = inArray(t.players.id, [...new Set(work.map((p) => p.playerId))]);
  const findable = and(sql`${t.players.blocked} is not true`, sql`${t.players.kyc}->>'status' = 'lolos'`);
  const players = await db
    .select()
    .from(t.players)
    .where(packageById(me.package).invite ? or(known, findable) : known)
    .orderBy(t.players.id);

  // A player's number of finished quests is public; which quests for other brands isn't
  const finishedElsewhere = await db
    .select({ playerId: t.participations.playerId })
    .from(t.participations)
    .where(
      and(
        eq(t.participations.status, 'selesai'),
        notInArray(t.participations.questId, questIds),
        inArray(
          t.participations.playerId,
          players.map((p) => p.id),
        ),
      ),
    )
    .orderBy(t.participations.playerId);

  const brandTx = await db.select().from(t.brandTransactions).where(eq(t.brandTransactions.brandId, id)).orderBy(desc(t.brandTransactions.date), t.brandTransactions.id);

  return {
    ...EMPTY,
    players: byId(players.map((r) => publicPlayer(fromRow<Player>(t.players, r)))),
    brands: { [id]: me },
    quests,
    participations: [...work, ...finishedElsewhere.map((f, i) => othersWork(`lain-${i}`, '', f.playerId, 'selesai'))],
    disputes: await disputesOf(db, work),
    invites: await invitesWhere(db, eq(t.invites.brandId, id)),
    brandTx: brandTx.map((r) => fromRow<BrandTx>(t.brandTransactions, r)),
    notifs: await inbox(db, 'brand', id),
  };
}

export const snapshotRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    app.get('/state', async (req): Promise<Snapshot> => {
      const actor = anyActorOf(req);
      if (actor.role === 'admin') throw new Refusal(403, 'forbidden', 'Hanya untuk akun player atau brand');
      // One transaction, so all parts show the same moment
      return db.transaction((tx) => (actor.role === 'player' ? playerSnapshot(tx, actor.playerId) : brandSnapshot(tx, actor.brandId)), {
        isolationLevel: 'repeatable read',
        accessMode: 'read only',
      });
    });
  };
