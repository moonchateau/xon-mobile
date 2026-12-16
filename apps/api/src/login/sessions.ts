/**
 * Sessions: a random token per login, looked up on each request. Unlike a
 * self-contained token (JWT) it can be withdrawn at once, by deleting the row.
 */
import { eq, lt } from 'drizzle-orm';

import type { Actor } from '../auth';
import type { Db } from '../db/client';
import { credentials, otpCodes, rateLimits, sessions } from '../db/schema';
import { newToken, tokenHash } from './crypto';

const HOUR = 3_600_000;
/** A session ends after this long without use. */
const LIFETIME = { player: 90 * 24 * HOUR, brand: 30 * 24 * HOUR, admin: 12 * HOUR } as const;
/** … and this long after logging in however much it's used, so a stolen token doesn't last forever. */
const MAX_AGE = { player: 365 * 24 * HOUR, brand: 180 * 24 * HOUR, admin: 7 * 24 * HOUR } as const;

export type Session = { token: string; expiresAt: string };
type Owner = { role: 'player'; playerId: string } | { role: 'brand' | 'admin'; credentialId: string };

export async function createSession(db: Db, { role, ...owner }: Owner): Promise<Session> {
  const now = new Date();
  const token = newToken();
  const expiresAt = new Date(now.getTime() + LIFETIME[role]);
  await db.insert(sessions).values({ tokenHash: tokenHash(token), ...owner, createdAt: now, expiresAt });
  return { token, expiresAt: expiresAt.toISOString() };
}

/** Whose token this is, or null when it's unknown or expired. Using a session extends it. */
export async function actorForToken(db: Db, token: string): Promise<Actor | null> {
  const hash = tokenHash(token);
  const [row] = await db
    .select({ playerId: sessions.playerId, expiresAt: sessions.expiresAt, createdAt: sessions.createdAt, role: credentials.role, brandId: credentials.brandId, name: credentials.name })
    .from(sessions)
    .leftJoin(credentials, eq(credentials.id, sessions.credentialId))
    .where(eq(sessions.tokenHash, hash));
  const now = Date.now();
  if (!row || row.expiresAt.getTime() <= now) return null;

  const actor: Actor | null = row.playerId
    ? { role: 'player', playerId: row.playerId }
    : row.role === 'admin'
      ? { role: 'admin', name: row.name! }
      : row.brandId
        ? { role: 'brand', brandId: row.brandId }
        : null;
  if (!actor) return null;

  const renewed = Math.min(now + LIFETIME[actor.role], row.createdAt.getTime() + MAX_AGE[actor.role]);
  // At most once an hour, so reading doesn't mean writing
  if (renewed - row.expiresAt.getTime() > HOUR) await db.update(sessions).set({ expiresAt: new Date(renewed) }).where(eq(sessions.tokenHash, hash));
  return actor;
}

/** Delete what has expired. Phase 5 moves this to a timed job; until then logging in triggers it. */
export async function tidyLogins(db: Db): Promise<void> {
  const now = new Date();
  await db.delete(sessions).where(lt(sessions.expiresAt, now));
  await db.delete(otpCodes).where(lt(otpCodes.expiresAt, now));
  await db.delete(rateLimits).where(lt(rateLimits.resetAt, now));
}

export async function endSession(db: Db, token: string): Promise<void> {
  await db.delete(sessions).where(eq(sessions.tokenHash, tokenHash(token)));
}
