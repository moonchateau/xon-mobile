/** Email + password + authenticator code: how brands and admins log in. */
import { and, eq, isNull, lt, or } from 'drizzle-orm';

import type { Db } from '../db/client';
import { credentials } from '../db/schema';
import { refuse } from '../errors';
import { newId } from '../ids';
import { hashSecret, matchTotp, verifySecret } from './crypto';
import { clearLimit, limit } from './limits';

/** Add this to an authenticator app to get real codes for the demo logins (demo.ts). */
export const DEMO_TOTP_SECRET = 'XONDEMOXONDEMOXONDEMOXONDEMOXOND';

/** Accepted as authenticator code in development mode. */
export const DEV_2FA_CODE = '000000';

export type Credential = typeof credentials.$inferSelect;
export type NewCredential = { role: 'brand' | 'admin'; brandId?: string; name: string; email: string; password: string; totpSecret: string };

const normaliseEmail = (email: string) => email.trim().toLowerCase();

export async function createCredential(db: Db, { password, email, ...rest }: NewCredential): Promise<string> {
  const id = newId('c');
  await db.insert(credentials).values({ id, ...rest, email: normaliseEmail(email), passwordHash: await hashSecret(password), createdAt: new Date() });
  return id;
}

export async function emailTaken(db: Db, email: string): Promise<boolean> {
  const rows = await db
    .select({ id: credentials.id })
    .from(credentials)
    .where(eq(credentials.email, normaliseEmail(email)));
  return rows.length > 0;
}

let decoy: Promise<string> | undefined;

/** Check email, password and code. The same answer for a wrong password and an unknown email. */
export async function checkCredential(db: Db, role: Credential['role'], login: { email: string; password: string; code: string }, ip: string, dev: boolean): Promise<Credential> {
  const email = normaliseEmail(login.email);
  await limit(db, `login-ip:${ip}`, 100, 3600);
  await limit(db, `login:${email}`, 10, 15 * 60);

  const [found] = await db
    .select()
    .from(credentials)
    .where(and(eq(credentials.email, email), eq(credentials.role, role)));
  // Compare with something even if there's no such account, so the answer takes equally long
  const ok = await verifySecret(login.password, found?.passwordHash ?? (await (decoy ??= hashSecret('decoy'))));
  // The demo logins' secrets are in the repository, so they only work in development
  if (!found || !ok || (!dev && found.totpSecret === DEMO_TOTP_SECRET)) throw refuse('wrong_credentials', 'Email atau kata sandi salah');

  if (!(dev && login.code === DEV_2FA_CODE)) {
    const step = matchTotp(found.totpSecret, login.code);
    if (step === null) throw refuse('wrong_code', 'Kode authenticator salah');
    // Each code works once, also when two requests send it at the same time
    const claimed = await db
      .update(credentials)
      .set({ totpLastStep: step })
      .where(and(eq(credentials.id, found.id), or(isNull(credentials.totpLastStep), lt(credentials.totpLastStep, step))))
      .returning({ id: credentials.id });
    if (!claimed.length) throw refuse('wrong_code', `Kode ini sudah dipakai. Tunggu kode berikutnya (${30 - (Math.floor(Date.now() / 1000) % 30)} detik).`);
  }
  await clearLimit(db, `login:${email}`);
  return found;
}

/**
 * Does the authenticator app show the right code for a secret that isn't stored yet?
 * While registering, `late` lets the code checked in one step still count in the last
 * one. That gives nothing away: whoever registers knows the secret anyway.
 */
export function confirmTotp(secret: string, code: string, dev: boolean, late?: number): void {
  if (dev && code === DEV_2FA_CODE) return;
  if (matchTotp(secret, code, late) === null) throw refuse('wrong_code', 'Kode authenticator salah');
}
