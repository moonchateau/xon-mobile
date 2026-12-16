/** The signed-in brand's account, package and balance. */
import type { FastifyPluginAsync } from 'fastify';
import { z } from 'zod';

import { brandOf } from '../auth';
import type { Db } from '../db/client';
import { newId } from '../ids';
import { execute } from '../rules/engine';
import { rupiahAmount, text } from './body';

const Ownership = z.object({ method: text(40).min(1), value: text(120), verified: z.boolean() });
const Register = z.object({
  name: text(80).min(3),
  industry: text(80).min(1),
  city: text(80).min(1),
  email: z.email().max(120),
  phone: text(20).min(9),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  bio: text(300).default(''),
  kyb: z.object({
    docs: z.object({ nib: z.boolean(), npwp: z.boolean(), akta: z.boolean() }),
    pic: z.object({ name: text(80).min(3), kyc: z.boolean() }),
    agency: z.boolean(),
    letterOfAuthority: z.boolean(),
    ownership: Ownership,
  }),
  twoFA: z.boolean(),
});
const Update = z.object({
  city: text(80).optional(),
  phone: text(20).min(9).optional(),
  bio: text(300).optional(),
  website: text(200).optional(),
  address: text(300).optional(),
  /** What a brand may change about its KYB: resubmit after a rejection, or complete its profile. */
  kyb: z.object({ status: z.literal('diproses').optional(), profileComplete: z.boolean().optional() }).optional(),
});
const Verified = z.object({ ownership: Ownership.optional(), twoFA: z.boolean().optional() });
const Package = z.object({ package: z.enum(['starter', 'pro', 'bisnis']) });
const Topup = z.object({ amount: rupiahAmount, method: text(60).min(1) });

export const brandRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    app.patch('/brand', async (req, reply) => {
      const actor = brandOf(req);
      const { kyb, ...data } = Update.parse(req.body);
      const resubmitted = kyb?.status ? { note: '', submittedAt: new Date().toISOString() } : {};
      await execute(db, { type: 'UPDATE_BRAND', brandId: actor.brandId, data: kyb ? { ...data, kyb: { ...kyb, ...resubmitted } } : data }, actor);
      return reply.status(204).send();
    });

    app.put('/brand/package', async (req, reply) => {
      const actor = brandOf(req);
      await execute(db, { type: 'SET_PACKAGE', brandId: actor.brandId, ...Package.parse(req.body) }, actor);
      return reply.status(204).send();
    });
  };

/** Steps whose real version needs an outside provider: payments and business checks. */
export const simulatedBrandRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** New brand, straight into the admin's KYB queue → { brandId }. Phase 3 adds the password. */
    app.post('/brands', async (req, reply) => {
      const id = newId('b');
      const body = Register.parse(req.body);
      const kyb = { ...body.kyb, status: 'diproses' as const, profileComplete: false, submittedAt: new Date().toISOString() };
      await execute(db, { type: 'REGISTER_BRAND', brand: { ...body, kyb, id } }, { role: 'brand', brandId: id });
      return reply.status(201).send({ brandId: id });
    });

    /** The app's simulated ownership / 2FA check results. */
    app.post('/brand/verifications', async (req, reply) => {
      const actor = brandOf(req);
      const { ownership, twoFA } = Verified.parse(req.body);
      const data = { ...(ownership && { kyb: { ownership } }), ...(twoFA !== undefined && { twoFA }) };
      await execute(db, { type: 'UPDATE_BRAND', brandId: actor.brandId, data }, actor);
      return reply.status(204).send();
    });

    /** Credits the balance right away. With a payment gateway, its confirmation does this instead. */
    app.post('/brand/topups', async (req, reply) => {
      const actor = brandOf(req);
      await execute(db, { type: 'TOPUP', brandId: actor.brandId, ...Topup.parse(req.body) }, actor);
      return reply.status(201).send({ ok: true });
    });
  };
