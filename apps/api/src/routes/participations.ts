/** Work on a quest: the player's progress and proof, the brand's review. */
import { eq } from 'drizzle-orm';
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { simulateAutoChecks } from '@xon/shared/autoCheck';

import { brandOf, playerOf } from '../auth';
import type { Db } from '../db/client';
import { participations, quests } from '../db/schema';
import { notFound } from '../errors';
import { newId } from '../ids';
import { execute } from '../rules/engine';
import { PidParams, iso, rating, text } from './body';

const ObjectiveParams = PidParams.extend({ index: z.coerce.number().int().min(0) });
const ProofBody = z.object({
  photos: z.array(z.object({ name: text(200).min(1), ts: iso, gps: text(100), uri: text(1000).optional() })).max(20),
  video: text(1000).nullable(),
  text: text(5000),
  link: text(1000),
  gps: z.object({ ok: z.boolean(), distM: z.number().min(0) }).nullable(),
});
const DisputeBody = z.object({ reason: text(1000).min(10) });
const RateBody = z.object({ rating, comment: text(500).default('') });
const ApproveBody = z.object({ rating: rating.nullable().default(null), comment: text(500).default('') });
const RejectBody = z.object({ reason: text(300).min(1) });

const pidOf = (req: { params: unknown }) => PidParams.parse(req.params).pid;

export const participationRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    
    /* ---------- Player ---------- */

    app.post('/participations/:pid/objectives/:index/toggle', async (req, reply) => {
      await execute(db, { type: 'TOGGLE_OBJECTIVE', ...ObjectiveParams.parse(req.params) }, playerOf(req));
      return reply.status(204).send();
    });

    /** Give up the slot: costs XP and reputation. */
    app.delete('/participations/:pid', async (req, reply) => {
      await execute(db, { type: 'CANCEL_PARTICIPATION', pid: pidOf(req) }, playerOf(req));
      return reply.status(204).send();
    });

    /** Ask an admin to overrule a rejection → { disputeId }. */
    app.post('/participations/:pid/dispute', async (req, reply) => {
      const id = newId('d');
      await execute(db, { type: 'OPEN_DISPUTE', pid: pidOf(req), id, ...DisputeBody.parse(req.body) }, playerOf(req));
      return reply.status(201).send({ disputeId: id });
    });

    app.post('/participations/:pid/brand-rating', async (req, reply) => {
      await execute(db, { type: 'RATE_BRAND', pid: pidOf(req), ...RateBody.parse(req.body) }, playerOf(req));
      return reply.status(201).send({ ok: true });
    });

    /* ---------- Brand ---------- */

    /** Accept the proof: pays the reward from escrow. */
    app.post('/participations/:pid/approve', async (req, reply) => {
      await execute(db, { type: 'APPROVE_WORK', pid: pidOf(req), ...ApproveBody.parse(req.body ?? {}) }, brandOf(req));
      return reply.status(204).send();
    });

    app.post('/participations/:pid/reject', async (req, reply) => {
      await execute(db, { type: 'REJECT_WORK', pid: pidOf(req), ...RejectBody.parse(req.body) }, brandOf(req));
      return reply.status(204).send();
    });
  };

/** Proof whose automatic checks are simulated (always clean). Phase 5 adds uploads and real checks. */
export const simulatedProofRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** Send proof for review → the automatic checks' result. */
    app.post('/participations/:pid/proof', async (req) => {
      const actor = playerOf(req);
      const pid = pidOf(req);
      const proof = { ...ProofBody.parse(req.body), ts: new Date().toISOString() };
      const [row] = await db
        .select({ need: quests.proof })
        .from(participations)
        .innerJoin(quests, eq(quests.id, participations.questId))
        .where(eq(participations.id, pid));
      if (!row) throw notFound('Pengerjaan', pid);
      const result = simulateAutoChecks(row.need);
      await execute(db, { type: 'SUBMIT_PROOF', pid, proof, ...result }, actor);
      return result;
    });
  };
