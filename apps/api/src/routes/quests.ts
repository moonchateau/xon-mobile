/**
 * Quest reads. Responses are the @xon/shared `Quest` type, so the app can use
 * them unchanged. Writes (create, close, …) arrive with the phase-2 rules.
 */
import { and, desc, eq, type SQL } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import type { Quest, QuestStatus } from '@xon/shared/types';

import type { Db } from '../db/client';
import { fromRow } from '../db/mappers';
import { quests } from '../db/schema';
import type { ApiError } from '../server';

const QUEST_STATUSES = ['aktif', 'draf', 'ditinjau_admin', 'selesai', 'takedown', 'ditolak'] as const satisfies readonly QuestStatus[];

const ListQuery = z.object({
  status: z.enum(QUEST_STATUSES).optional(),
  brandId: z.string().min(1).optional(),
});

const IdParams = z.object({ id: z.string().min(1) });

export const questRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** GET /v1/quests?status=aktif&brandId=b1 → Quest[], newest first. */
    app.get('/quests', async (req): Promise<Quest[]> => {
      const q = ListQuery.parse(req.query);
      const where: SQL[] = [];
      if (q.status) where.push(eq(quests.status, q.status));
      if (q.brandId) where.push(eq(quests.brandId, q.brandId));
      const rows = await db
        .select()
        .from(quests)
        .where(and(...where))
        .orderBy(desc(quests.createdAt), quests.id);
      return rows.map((r) => fromRow<Quest>(quests, r));
    });

    /** GET /v1/quests/:id → Quest, or 404. */
    app.get('/quests/:id', async (req, reply) => {
      const { id } = IdParams.parse(req.params);
      const [row] = await db.select().from(quests).where(eq(quests.id, id));
      if (!row) return reply.status(404).send({ error: { code: 'not_found', message: `Quest ${id} not found` } } satisfies ApiError);
      return fromRow<Quest>(quests, row);
    });
  };
