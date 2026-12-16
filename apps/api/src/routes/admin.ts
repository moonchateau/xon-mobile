/** Admin decisions: verification queues, moderation, disputes, fraud. */
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { adminOf } from '../auth';
import type { Db } from '../db/client';
import { execute } from '../rules/engine';
import { IdParams, note } from './body';

const Decision = z.object({ approve: z.boolean(), note: note.optional() });
const KybDecision = Decision.extend({ block: z.boolean().optional() });
const RequiredNote = z.object({ note: note.min(1) });
const OptionalNote = z.object({ note: note.optional() });
const Resolve = z.object({ winner: z.enum(['player', 'brand']), note: note.min(1) });
const FraudAction = z.object({ action: z.enum(['blokir', 'aman']), note: note.optional() });
const Appeal = z.object({ accept: z.boolean(), note: note.optional() });

export const adminRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    const idOf = (req: { params: unknown }) => IdParams.parse(req.params).id;

    app.post('/admin/brands/:id/kyb-decision', async (req, reply) => {
      await execute(db, { type: 'KYB_DECISION', brandId: idOf(req), ...KybDecision.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/players/:id/kyc-decision', async (req, reply) => {
      await execute(db, { type: 'KYC_DECISION', playerId: idOf(req), ...Decision.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/quests/:id/decision', async (req, reply) => {
      await execute(db, { type: 'QUEST_DECISION', questId: idOf(req), ...Decision.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/quests/:id/takedown', async (req, reply) => {
      await execute(db, { type: 'TAKEDOWN_QUEST', questId: idOf(req), ...RequiredNote.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/quests/:id/dismiss-reports', async (req, reply) => {
      await execute(db, { type: 'DISMISS_REPORTS', questId: idOf(req), ...OptionalNote.parse(req.body ?? {}) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/disputes/:id/resolve', async (req, reply) => {
      await execute(db, { type: 'RESOLVE_DISPUTE', disputeId: idOf(req), ...Resolve.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/fraud-flags/:id/action', async (req, reply) => {
      await execute(db, { type: 'FRAUD_ACTION', flagId: idOf(req), ...FraudAction.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
    app.post('/admin/fraud-flags/:id/appeal-decision', async (req, reply) => {
      await execute(db, { type: 'APPEAL_DECISION', flagId: idOf(req), ...Appeal.parse(req.body) }, adminOf(req));
      return reply.status(204).send();
    });
  };
