/** The signed-in player's account and wallet. */
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { playerOf } from '../auth';
import { isUniqueViolation, type Db } from '../db/client';
import { refuse } from '../errors';
import { newId } from '../ids';
import { execute } from '../rules/engine';
import { category, iso, note, rupiahAmount, text } from './body';

const Register = z.object({ name: text(80).default(''), phone: text(20).min(9) });
/** No name: it has to stay the one on the KTP. */
const Profile = z.object({ city: text(80).optional(), interests: z.array(category).max(7).optional(), bio: text(300).optional() });
const Bank = z.object({ type: z.enum(['bank', 'ewallet']), label: text(40).min(1), number: text(40).min(1), name: text(80).min(1) });
const KycBody = z.discriminatedUnion('status', [
  z.object({ status: z.literal('lolos'), name: text(80).min(1), nik: text(30).min(1), dob: z.iso.date(), liveness: z.number().min(0).max(100), bank: Bank }),
  z.object({ status: z.literal('ditolak'), name: text(80).min(1), dob: z.iso.date().optional(), note }),
]);
const Push = z.object({ key: z.enum(['quest', 'review', 'wallet', 'promo']) });
const TitleBadge = z.object({ badge: text(40).min(1) });
const Target = z.object({ name: text(60).min(1), emoji: text(16).min(1), amount: rupiahAmount.min(10_000), deadline: iso, createdAt: iso.optional() });
const Withdraw = z.object({ amount: rupiahAmount, bank: text(80).min(1) });

export const playerRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    app.patch('/me/profile', async (req, reply) => {
      const actor = playerOf(req);
      await execute(db, { type: 'SET_PROFILE', playerId: actor.playerId, data: Profile.parse(req.body) }, actor);
      return reply.status(204).send();
    });

    app.post('/me/push/toggle', async (req, reply) => {
      const actor = playerOf(req);
      await execute(db, { type: 'TOGGLE_PUSH', playerId: actor.playerId, ...Push.parse(req.body) }, actor);
      return reply.status(204).send();
    });

    app.put('/me/title-badge', async (req, reply) => {
      const actor = playerOf(req);
      await execute(db, { type: 'SET_TITLE_BADGE', playerId: actor.playerId, ...TitleBadge.parse(req.body) }, actor);
      return reply.status(204).send();
    });

    app.put('/me/target', async (req, reply) => {
      const actor = playerOf(req);
      const { createdAt = new Date().toISOString(), ...target } = Target.parse(req.body);
      await execute(db, { type: 'SET_TARGET', playerId: actor.playerId, target: { ...target, createdAt } }, actor);
      return reply.status(204).send();
    });

    app.post('/me/withdrawals', async (req, reply) => {
      const actor = playerOf(req);
      await execute(db, { type: 'WITHDRAW', playerId: actor.playerId, ...Withdraw.parse(req.body) }, actor);
      return reply.status(201).send({ ok: true });
    });
  };

/** Steps whose real version needs an outside provider: OTP and identity checks. */
export const simulatedPlayerRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** New player → { playerId }. Phase 3 asks for an OTP first. */
    app.post('/players', async (req, reply) => {
      const id = newId('w');
      const body = Register.parse(req.body);
      await execute(db, { type: 'REGISTER_PLAYER', id, ...body }, { role: 'player', playerId: id }).catch((e: unknown) => {
        if (isUniqueViolation(e)) throw refuse('phone_taken', 'Nomor HP ini sudah terdaftar');
        throw e;
      });
      return reply.status(201).send({ playerId: id });
    });

    /** The app's simulated KYC result. A KYC provider decides this later, not the caller. */
    app.put('/me/kyc', async (req, reply) => {
      const actor = playerOf(req);
      const body = KycBody.parse(req.body);
      const kyc = body.status === 'lolos' ? { ...body, verifiedAt: new Date().toISOString() } : body;
      await execute(db, { type: 'SET_KYC', playerId: actor.playerId, kyc }, actor);
      return reply.status(204).send();
    });
  };
