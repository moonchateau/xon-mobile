/**
 * Quests. Responses are the @xon/shared `Quest` type, so the app can use them
 * unchanged. Anyone can read published quests; drafts and the like only show up
 * for the brand that owns them and for admins.
 */
import { and, desc, eq, inArray, or, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { XP_BY_DIFFICULTY } from '@xon/shared/mock';
import type { Quest, QuestStatus } from '@xon/shared/types';

import { brandOf, playerOf, type Actor } from '../auth';
import type { Db } from '../db/client';
import { fromRow } from '../db/mappers';
import { quests } from '../db/schema';
import { notFound } from '../errors';
import { newId } from '../ids';
import { execute } from '../rules/engine';
import { IdParams, category, iso, note, text } from './body';

const QUEST_STATUSES = ['aktif', 'draf', 'ditinjau_admin', 'selesai', 'takedown', 'ditolak'] as const satisfies readonly QuestStatus[];
/** Players still see quests they worked on after these closed. */
const PUBLIC_STATUSES: QuestStatus[] = ['aktif', 'selesai', 'takedown'];

const ListQuery = z.object({
  status: z.enum(QUEST_STATUSES).optional(),
  brandId: z.string().min(1).optional(),
});

/** What the brand fills in. The server decides everything else (xp, funded, createdAt, …). */
const QuestBody = z.object({
  status: z.enum(['draf', 'aktif']),
  title: text(120).min(1),
  goal: text(300).default(''),
  category,
  description: text(3000),
  location: text(200),
  online: z.boolean(),
  mapPos: z.object({ x: z.number().min(0).max(100), y: z.number().min(0).max(100) }).nullable().default(null),
  coords: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  radius: z.number().int().min(0).max(100_000),
  distanceKm: z.number().min(0).nullable().default(null),
  minLevel: z.enum(['bronze', 'silver', 'gold', 'platinum']),
  difficulty: z.enum(['mudah', 'sedang', 'sulit']),
  durationMin: z.number().int().min(1).max(100_000),
  startDate: iso,
  endDate: iso,
  slots: z.number().int().min(1).max(100),
  reward: z.number().int().min(0).max(1_000_000_000),
  requirements: z.array(text(300).min(1)).max(30),
  objectives: z.array(text(300).min(1)).max(30),
  proof: z.object({ photo: z.boolean(), video: z.boolean(), gps: z.boolean(), text: z.boolean(), link: z.boolean() }),
  proofExample: text(1000).default(''),
  playerFilter: z.object({ city: text(80), minRating: z.number().min(0).max(5) }).optional(),
  template: text(40).optional(),
});
const ReportBody = z.object({ reason: text(100).min(1), note: note.default('') });
const InviteBody = z.object({ playerId: z.string().min(1) });

/** Which quests the caller may read; undefined = all of them. */
function visibleTo(actor: Actor | null): SQL | undefined {
  if (actor?.role === 'admin') return undefined;
  const published = inArray(quests.status, PUBLIC_STATUSES);
  return actor?.role === 'brand' ? or(published, eq(quests.brandId, actor.brandId)) : published;
}

/** An admin's note is for the brand it's about. */
function questFor(actor: Actor | null, row: typeof quests.$inferSelect): Quest {
  const q = fromRow<Quest>(quests, row);
  if (actor?.role !== 'admin' && !(actor?.role === 'brand' && actor.brandId === q.brandId)) delete q.adminNote;
  return q;
}

export const questRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const find = async (id: string, actor: Actor | null): Promise<Quest> => {
      const [row] = await db
        .select()
        .from(quests)
        .where(and(eq(quests.id, id), visibleTo(actor)));
      if (!row) throw notFound('Quest', id);
      return questFor(actor, row);
    };

    /** GET /v1/quests?status=aktif&brandId=b1 → Quest[], newest first. */
    app.get('/quests', async (req): Promise<Quest[]> => {
      const q = ListQuery.parse(req.query);
      const rows = await db
        .select()
        .from(quests)
        .where(and(visibleTo(req.actor), q.status ? eq(quests.status, q.status) : undefined, q.brandId ? eq(quests.brandId, q.brandId) : undefined))
        .orderBy(desc(quests.createdAt), quests.id);
      return rows.map((r) => questFor(req.actor, r));
    });

    /** GET /v1/quests/:id → Quest, or 404. */
    app.get('/quests/:id', (req) => find(IdParams.parse(req.params).id, req.actor));

    /* ---------- Brand ---------- */

    /** Save a draft or publish (status 'aktif'), which funds escrow + the 5% fee → { questId }. */
    app.post('/quests', async (req, reply) => {
      const actor = brandOf(req);
      const body = QuestBody.parse(req.body);
      const id = newId('q');
      const quest: Quest = { ...body, id, brandId: actor.brandId, xp: XP_BY_DIFFICULTY[body.difficulty], baseFilled: 0, funded: false, createdAt: new Date().toISOString() };
      await execute(db, { type: 'SAVE_QUEST', quest }, actor);
      return reply.status(201).send({ questId: id });
    });

    /** Change a draft, or publish it. */
    app.put('/quests/:id', async (req) => {
      const actor = brandOf(req);
      const body = QuestBody.parse(req.body);
      const { id } = IdParams.parse(req.params);
      const old = await find(id, actor);
      if (old.brandId !== actor.brandId) throw notFound('Quest', id);
      const quest: Quest = { ...body, id, brandId: old.brandId, xp: XP_BY_DIFFICULTY[body.difficulty], baseFilled: old.baseFilled, funded: false, createdAt: old.createdAt };
      await execute(db, { type: 'SAVE_QUEST', quest }, actor);
      return { questId: id };
    });

    /** Stop taking players; unused escrow goes back to the brand. */
    app.post('/quests/:id/close', async (req, reply) => {
      await execute(db, { type: 'CLOSE_QUEST', questId: IdParams.parse(req.params).id }, brandOf(req));
      return reply.status(204).send();
    });

    app.delete('/quests/:id', async (req, reply) => {
      await execute(db, { type: 'DELETE_QUEST', questId: IdParams.parse(req.params).id }, brandOf(req));
      return reply.status(204).send();
    });

    app.post('/quests/:id/invites', async (req, reply) => {
      await execute(db, { type: 'INVITE_PLAYER', questId: IdParams.parse(req.params).id, ...InviteBody.parse(req.body) }, brandOf(req));
      return reply.status(201).send({ ok: true });
    });

    /* ---------- Player ---------- */

    /** Take a slot → { pid }. */
    app.post('/quests/:id/take', async (req, reply) => {
      const actor = playerOf(req);
      const pid = newId('p');
      await execute(db, { type: 'TAKE_QUEST', questId: IdParams.parse(req.params).id, playerId: actor.playerId, pid }, actor);
      return reply.status(201).send({ pid });
    });

    app.post('/quests/:id/reports', async (req, reply) => {
      const actor = playerOf(req);
      await execute(db, { type: 'REPORT_QUEST', questId: IdParams.parse(req.params).id, playerId: actor.playerId, ...ReportBody.parse(req.body) }, actor);
      return reply.status(201).send({ ok: true });
    });
  };
