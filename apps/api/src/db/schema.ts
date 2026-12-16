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
import { sql } from 'drizzle-orm';
import { bigint, boolean, check, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, uniqueIndex, type AnyPgColumn } from 'drizzle-orm/pg-core';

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

/** A phone number without spaces and dashes. */
export const digitsOf = (phone: AnyPgColumn) => sql`regexp_replace(${phone}, '[^0-9]', '', 'g')`;

/* ---------------- Player ---------------- */

export const players = pgTable(
  'players',
  {
  id: text().primaryKey(),
  name: text().notNull(),
  phone: text(),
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
},
  // One account per number, however it's written: 0812-3456-7890 = 081234567890
  (t) => [uniqueIndex('players_phone_digits').on(digitsOf(t.phone))],
);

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

/* ---------------- Login (src/login) ---------------- */

/** Email logins: brands and admins. Players log in with their phone number. */
export const credentials = pgTable('credentials', {
  id: text().primaryKey(),
  role: text().$type<'brand' | 'admin'>().notNull(),
  /** Set for brands. */
  brandId: text()
    .unique()
    .references(() => brands.id, { onDelete: 'cascade' }),
  /** Shown in the admin log. */
  name: text().notNull(),
  /** Lower case. */
  email: text().notNull().unique(),
  passwordHash: text().notNull(),
  totpSecret: text().notNull(),
  /** The last authenticator code used, so it can't be used again. */
  totpLastStep: integer(),
  createdAt: ts().notNull(),
});

export const sessions = pgTable(
  'sessions',
  {
    /** SHA-256 of the token; the token itself is only known to the client. */
    tokenHash: text().primaryKey(),
    playerId: text().references(() => players.id, { onDelete: 'cascade' }),
    credentialId: text().references(() => credentials.id, { onDelete: 'cascade' }),
    createdAt: ts().notNull(),
    expiresAt: ts().notNull(),
  },
  (t) => [index().on(t.expiresAt), check('sessions_one_owner', sql`num_nonnulls(${t.playerId}, ${t.credentialId}) = 1`)],
);

/**
 * One-time codes sent. Each request gets its own row, named by a random id only
 * the requester knows, so nobody else can use up the guesses for your code.
 */
export const otpCodes = pgTable('otp_codes', {
  id: text().primaryKey(),
  phone: text().notNull(),
  codeHash: text().notNull(),
  attempts: integer().notNull(),
  expiresAt: ts().notNull(),
});

/** Counters behind "too many attempts" (login/limits.ts). */
export const rateLimits = pgTable('rate_limits', {
  key: text().primaryKey(),
  count: integer().notNull(),
  resetAt: ts().notNull(),
});
