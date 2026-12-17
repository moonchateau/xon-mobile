/** Logging in, registering and logging out. Each answers with a session token for `Authorization: Bearer …`. */
import type { FastifyPluginAsync, FastifyRequest } from 'fastify';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { anyActorOf } from '../auth';
import { isUniqueViolation, type Db } from '../db/client';
import { digitsOf, players } from '../db/schema';
import { refuse } from '../errors';
import { newId } from '../ids';
import { checkCredential, confirmTotp, createCredential, emailTaken } from '../login/credentials';
import { newTotpSecret, totpUrl } from '../login/crypto';
import { limit } from '../login/limits';
import { checkOtp, normalisePhone, sendOtp, type SmsSender } from '../login/otp';
import { createSession, endSession, tidyLogins } from '../login/sessions';
import { execute } from '../rules/engine';
import { text } from './body';
import { BrandProfile } from './brands';

const phone = text(30).transform((s, ctx) => normalisePhone(s) ?? (ctx.addIssue({ code: 'custom', message: 'Nomor HP tidak valid' }), z.NEVER));
const code = z.string().regex(/^\d{6}$/);
const email = z.email().max(120);
const password = z.string().min(6).max(200);

const OtpBody = z.object({ phone });
const PlayerLogin = z.object({ otpId: text(60).min(1), code });
const PlayerRegister = PlayerLogin.extend({ name: text(80).min(1) });
const EmailLogin = z.object({ email, password: z.string().max(200), code });
const TwoFaSetup = z.object({ email });
const Totp = z.object({ secret: z.string().regex(/^[A-Z2-7]{32}$/), code });
const BrandRegister = BrandProfile.extend({ password, totp: Totp });

/** How old the authenticator code may be when the registration is sent, in steps of 30 seconds. */
const REGISTER_LATE = 2 * 60;

export const authRoutes =
  (db: Db, { dev, sms }: { dev: boolean; sms?: SmsSender }): FastifyPluginAsync =>
  async (app) => {
    const findPlayer = async (digits: string) => {
      const [row] = await db
        .select({ id: players.id })
        .from(players)
        .where(eq(digitsOf(players.phone), digits));
      return row?.id;
    };

    /* ---------- Player: phone + one-time code ---------- */

    /** Send a code → `{ otpId, expiresIn, resendAfter }`; log in with that `otpId`. The answer doesn't tell whether the number has an account. In development it contains the code. */
    app.post('/auth/otp', async (req) => {
      const { code: sent, ...info } = await sendOtp(db, sms, OtpBody.parse(req.body).phone, req.ip);
      return dev ? { ...info, devCode: sent } : info;
    });

    app.post('/auth/player/login', async (req) => {
      const { phone: proven, useUp } = await checkOtp(db, PlayerLogin.parse(req.body), req.ip);
      const playerId = await findPlayer(proven);
      if (!playerId) throw refuse('not_registered', 'Nomor ini belum terdaftar. Daftar dulu sebagai player baru.');
      const session = await db.transaction(async (tx) => {
        await useUp(tx);
        return createSession(tx, { role: 'player', playerId });
      });
      await tidyLogins(db);
      return { ...session, playerId };
    });

    app.post('/auth/player/register', async (req, reply) => {
      const body = PlayerRegister.parse(req.body);
      const { phone: proven, useUp } = await checkOtp(db, body, req.ip);
      const playerId = newId('w');
      const session = await db
        .transaction(async (tx) => {
          await useUp(tx);
          await execute(tx, { type: 'REGISTER_PLAYER', id: playerId, name: body.name, phone: proven }, { role: 'player', playerId });
          return createSession(tx, { role: 'player', playerId });
        })
        .catch((e: unknown) => {
          if (isUniqueViolation(e)) throw refuse('phone_taken', 'Nomor HP ini sudah terdaftar. Masuk saja.');
          throw e;
        });
      return reply.status(201).send({ ...session, playerId });
    });

    /* ---------- Brand: email + password + authenticator app ---------- */

    /** A new secret for the authenticator app, to show as a QR code while registering. */
    app.post('/auth/brand/2fa-setup', async (req) => {
      const body = TwoFaSetup.parse(req.body);
      const secret = newTotpSecret();
      return { secret, url: totpUrl(secret, body.email) };
    });

    /** Is the authenticator app set up right? Tells right away, instead of at the end of registering. */
    app.post('/auth/brand/2fa-check', async (req, reply) => {
      const { secret, code: shown } = Totp.parse(req.body);
      confirmTotp(secret, shown, dev);
      return reply.status(204).send();
    });

    /** New brand, into the admin's KYB queue. */
    app.post('/auth/brand/register', async (req, reply) => {
      const { password: pass, totp, ...profile } = BrandRegister.parse(req.body);
      await limit(db, `register-ip:${req.ip}`, 20, 3600);
      confirmTotp(totp.secret, totp.code, dev, REGISTER_LATE);
      if (await emailTaken(db, profile.email)) throw refuse('email_taken', 'Email ini sudah terdaftar');

      const brandId = newId('b');
      const kyb = { ...profile.kyb, status: 'diproses' as const, profileComplete: false, submittedAt: new Date().toISOString() };
      if (!dev) {
        // Checked by a provider or an admin, not by the brand saying so
        kyb.pic = { ...kyb.pic, kyc: false };
        kyb.ownership = { ...kyb.ownership, verified: false };
      }
      const session = await db
        .transaction(async (tx) => {
          await execute(tx, { type: 'REGISTER_BRAND', brand: { ...profile, kyb, twoFA: true, id: brandId } }, { role: 'brand', brandId });
          const credentialId = await createCredential(tx, { role: 'brand', brandId, name: profile.name, email: profile.email, password: pass, totpSecret: totp.secret });
          return createSession(tx, { role: 'brand', credentialId });
        })
        .catch((e: unknown) => {
          if (isUniqueViolation(e)) throw refuse('email_taken', 'Email ini sudah terdaftar');
          throw e;
        });
      return reply.status(201).send({ ...session, brandId });
    });

    const emailLogin = async (req: FastifyRequest, role: 'brand' | 'admin') => {
      const found = await checkCredential(db, role, EmailLogin.parse(req.body), req.ip, dev);
      const session = await createSession(db, { role, credentialId: found.id });
      await tidyLogins(db);
      return { session, found };
    };
    app.post('/auth/brand/login', async (req) => {
      const { session, found } = await emailLogin(req, 'brand');
      return { ...session, brandId: found.brandId };
    });
    /** For the admin web. Accounts are made with `npm run admin:create`. */
    app.post('/auth/admin/login', async (req) => {
      const { session, found } = await emailLogin(req, 'admin');
      return { ...session, name: found.name };
    });

    /* ---------- Session ---------- */

    /** Whose session this is: `{ role, playerId | brandId | name }`. */
    app.get('/auth/me', async (req) => anyActorOf(req));

    app.post('/auth/logout', async (req, reply) => {
      anyActorOf(req);
      const token = req.headers.authorization?.replace(/^Bearer /, '');
      if (token) await endSession(db, token);
      return reply.status(204).send();
    });
  };
