/** "Too many attempts": counters in the database, so they hold across restarts and several servers. */
import { eq, sql } from 'drizzle-orm';

import type { Db } from '../db/client';
import { rateLimits } from '../db/schema';
import { Refusal } from '../errors';

/** Count one attempt for `key`; refuse when there were more than `max` in `seconds`. */
export async function limit(db: Db, key: string, max: number, seconds: number): Promise<void> {
  const now = new Date();
  const fresh = { count: 1, resetAt: new Date(now.getTime() + seconds * 1000) };
  const over = sql`${rateLimits.resetAt} <= ${now.toISOString()}`;
  const [row] = await db
    .insert(rateLimits)
    .values({ key, ...fresh })
    .onConflictDoUpdate({
      target: rateLimits.key,
      set: {
        count: sql`CASE WHEN ${over} THEN 1 ELSE ${rateLimits.count} + 1 END`,
        resetAt: sql`CASE WHEN ${over} THEN ${fresh.resetAt.toISOString()} ELSE ${rateLimits.resetAt} END`,
      },
    })
    .returning();
  if (row.count <= max) return;
  const retryAfter = Math.max(1, Math.ceil((row.resetAt.getTime() - now.getTime()) / 1000));
  throw new Refusal(429, 'too_many', `Terlalu banyak percobaan. Coba lagi dalam ${retryAfter < 60 ? `${retryAfter} detik` : `${Math.ceil(retryAfter / 60)} menit`}.`, { retryAfter });
}

export async function clearLimit(db: Db, key: string): Promise<void> {
  await db.delete(rateLimits).where(eq(rateLimits.key, key));
}
