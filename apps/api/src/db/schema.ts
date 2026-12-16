/**
 * Database schema. One table per collection of the app state (`AppState` in
 * @xon/shared/types). Nested value objects that are always read and written
 * whole (KYC details, proof, auto-check results, …) are `jsonb`; everything the
 * server filters, joins or sums on is a real column.
 *
 * TypeScript keys stay camelCase like the domain types; the database uses
 * snake_case (`casing: 'snake_case'` in the client and drizzle.config.ts).
 * Rupiah amounts are bigint, read back as JS numbers. Every timestamp is
 * `timestamptz` and maps to the ISO strings of the domain types (see mappers.ts).
 *
 * Optional fields of the domain types are nullable columns without a default,
 * so a missing value round-trips as "absent" rather than becoming false/0.
 */
import { bigint, boolean, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core';

import type {
  AiAssist,
  AutoChecks,
  BrandTx,
  Difficulty,
  Dispute,
  FraudFlag,
  Invite,
  KategoriId,
  Kyb,
  Kyc,
  LevelId,
  NotifIcon,
  PackageId,
  ParticipationStatus,
  Player,
  Proof,
  ProofNeed,
  Quest,
  QuestStatus,
  Report,
  Review,
  Role,
  Streak,
  Wallet,
  Withdrawal,
} from '@xon/shared/types';

const ts = () => timestamp({ withTimezone: true, mode: 'date' });
const money = () => bigint({ mode: 'number' });

/* ---------------- Player ---------------- */

export const players = pgTable('players', {
  id: text().primaryKey(),
  name: text().notNull(),
  phone: text().unique(),
  city: text().notNull(),
  interests: jsonb().$type<KategoriId[]>().notNull(),
  color: text().notNull(),
  xp: integer().notNull(),
  reputation: integer().notNull(),
  rating: doublePrecision().notNull(),
  badges: jsonb().$type<string[]>().notNull(),
  titleBadge: text(),
  streak: jsonb().$type<Streak>(),
  referral: jsonb().$type<NonNullable<Player['referral']>>(),
  kyc: jsonb().$type<Kyc>().notNull(),
  wallets: jsonb().$type<Wallet[]>(),
  push: jsonb().$type<NonNullable<Player['push']>>(),
  bio: text(),
  joined: ts(),
  device: text(),
  flagged: boolean(),
  blocked: boolean(),
  isNew: boolean(),
});

export const savingTargets = pgTable('saving_targets', {
  playerId: text()
    .primaryKey()
    .references(() => players.id, { onDelete: 'cascade' }),
  name: text().notNull(),
  emoji: text().notNull(),
  amount: money().notNull(),
  deadline: ts().notNull(),
  createdAt: ts().notNull(),
});

/**
 * Daily missions a player has finished, one row per mission per day. The list
 * of missions itself is fixed (`seedDailies` in @xon/shared); see db/dailies.ts.
 */
export const dailyCompletions = pgTable(
  'daily_completions',
  {
    playerId: text()
      .notNull()
      .references(() => players.id, { onDelete: 'cascade' }),
    dailyId: text().notNull(),
    /** Calendar day in the server's time zone (Asia/Jakarta). */
    day: date({ mode: 'string' }).notNull(),
  },
  (t) => [primaryKey({ columns: [t.playerId, t.dailyId, t.day] })],
);

/* ---------------- Brand ---------------- */

export const brands = pgTable('brands', {
  id: text().primaryKey(),
  name: text().notNull(),
  industry: text().notNull(),
  city: text().notNull(),
  email: text(),
  phone: text(),
  color: text().notNull(),
  rating: doublePrecision().notNull(),
  reputation: integer().notNull(),
  package: text().$type<PackageId>().notNull(),
  firstQuestApproved: boolean().notNull(),
  totalQuests: integer().notNull(),
  bio: text(),
  website: text(),
  address: text(),
  kyb: jsonb().$type<Kyb>().notNull(),
  twoFA: boolean('two_fa'),
  badBrand: boolean(),
  blocked: boolean(),
  similarTo: text(),
});

export const brandTransactions = pgTable(
  'brand_transactions',
  {
    id: text().primaryKey(),
    brandId: text()
      .notNull()
      .references(() => brands.id, { onDelete: 'cascade' }),
    type: text().$type<BrandTx['type']>().notNull(),
    label: text().notNull(),
    amount: money().notNull(),
    date: ts().notNull(),
  },
  (t) => [index().on(t.brandId)],
);

/* ---------------- Quest ---------------- */

export const quests = pgTable(
  'quests',
  {
    id: text().primaryKey(),
    brandId: text()
      .notNull()
      .references(() => brands.id),
    title: text().notNull(),
    goal: text(),
    category: text().$type<KategoriId>().notNull(),
    description: text().notNull(),
    location: text().notNull(),
    online: boolean().notNull(),
    mapPos: jsonb().$type<NonNullable<Quest['mapPos']>>(),
    coords: jsonb().$type<NonNullable<Quest['coords']>>(),
    radius: integer().notNull(),
    distanceKm: doublePrecision(),
    baseFilled: integer().notNull(),
    status: text().$type<QuestStatus>().notNull(),
    funded: boolean().notNull(),
    minLevel: text().$type<LevelId>().notNull(),
    difficulty: text().$type<Difficulty>().notNull(),
    durationMin: integer().notNull(),
    startDate: ts().notNull(),
    endDate: ts().notNull(),
    slots: integer().notNull(),
    reward: money().notNull(),
    xp: integer().notNull(),
    requirements: jsonb().$type<string[]>().notNull(),
    objectives: jsonb().$type<string[]>().notNull(),
    proof: jsonb().$type<ProofNeed>().notNull(),
    proofExample: text(),
    playerFilter: jsonb().$type<NonNullable<Quest['playerFilter']>>(),
    createdAt: ts().notNull(),
    template: text(),
    adminNote: text(),
  },
  (t) => [index().on(t.brandId), index().on(t.status)],
);

/* ---------------- Participation / submission ---------------- */

export const participations = pgTable(
  'participations',
  {
    id: text().primaryKey(),
    questId: text()
      .notNull()
      .references(() => quests.id),
    playerId: text()
      .notNull()
      .references(() => players.id),
    status: text().$type<ParticipationStatus>().notNull(),
    progress: jsonb().$type<boolean[]>().notNull(),
    takenAt: ts().notNull(),
    lockedUntil: ts(),
    submittedAt: ts(),
    proof: jsonb().$type<Proof>(),
    checks: jsonb().$type<AutoChecks>(),
    ai: jsonb().$type<AiAssist>(),
    rejectReason: text().notNull(),
    attempts: integer().notNull(),
    review: jsonb().$type<Review>(),
    brandRating: jsonb().$type<{ rating: number; comment: string; date?: string }>(),
    paidAt: ts(),
    xpEarned: integer().notNull(),
    autoApproveAt: ts(),
    autoApproved: boolean(),
    adminApproved: boolean(),
    /** Not a foreign key: disputes also point back here (see `disputes.pid`). */
    disputeId: text(),
    final: boolean(),
  },
  (t) => [uniqueIndex().on(t.questId, t.playerId), index().on(t.playerId), index().on(t.status)],
);

/* ---------------- Trust & safety ---------------- */

export const disputes = pgTable('disputes', {
  id: text().primaryKey(),
  pid: text()
    .notNull()
    .references(() => participations.id),
  openedBy: text().$type<Dispute['openedBy']>().notNull(),
  reason: text().notNull(),
  status: text().$type<Dispute['status']>().notNull(),
  createdAt: ts().notNull(),
  slaDue: ts().notNull(),
  winner: text().$type<NonNullable<Dispute['winner']>>(),
  note: text(),
  decidedAt: ts(),
});

export const fraudFlags = pgTable(
  'fraud_flags',
  {
    id: text().primaryKey(),
    playerId: text()
      .notNull()
      .references(() => players.id),
    relatedId: text(),
    type: text().notNull(),
    severity: text().$type<FraudFlag['severity']>().notNull(),
    detail: text().notNull(),
    status: text().$type<FraudFlag['status']>().notNull(),
    date: ts().notNull(),
    pid: text(),
    appeal: jsonb().$type<NonNullable<FraudFlag['appeal']>>(),
  },
  (t) => [index().on(t.playerId)],
);

export const reports = pgTable('reports', {
  id: text().primaryKey(),
  questId: text()
    .notNull()
    .references(() => quests.id),
  /** Who reported (a player id in the mockup). `by` in the domain type. */
  by: text('reported_by').notNull(),
  reason: text().notNull(),
  note: text().notNull(),
  status: text().$type<Report['status']>().notNull(),
  date: ts().notNull(),
});

export const invites = pgTable(
  'invites',
  {
    id: text().primaryKey(),
    questId: text()
      .notNull()
      .references(() => quests.id),
    playerId: text()
      .notNull()
      .references(() => players.id),
    brandId: text()
      .notNull()
      .references(() => brands.id),
    status: text().$type<Invite['status']>().notNull(),
    date: ts().notNull(),
  },
  (t) => [index().on(t.questId, t.playerId)],
);

/* ---------------- Money ---------------- */

export const withdrawals = pgTable(
  'withdrawals',
  {
    id: text().primaryKey(),
    playerId: text()
      .notNull()
      .references(() => players.id),
    amount: money().notNull(),
    date: ts().notNull(),
    bank: text().notNull(),
    status: text().$type<Withdrawal['status']>().notNull(),
    suspicious: text(),
  },
  (t) => [index().on(t.playerId)],
);

/* ---------------- Notifications & audit ---------------- */

export const notifications = pgTable(
  'notifications',
  {
    id: text().primaryKey(),
    role: text().$type<Role>().notNull(),
    /** Player id, brand id or 'admin'. `to` in the domain type. */
    to: text('recipient').notNull(),
    icon: text().$type<NotifIcon>().notNull(),
    title: text().notNull(),
    body: text().notNull(),
    date: ts().notNull(),
    read: boolean().notNull(),
    link: text(),
  },
  (t) => [index().on(t.role, t.to)],
);

export const adminLog = pgTable('admin_log', {
  id: text().primaryKey(),
  action: text().notNull(),
  target: text().notNull(),
  note: text().notNull(),
  date: ts().notNull(),
  /** Admin's display name. `by` in the domain type. */
  by: text('admin_name').notNull(),
});
