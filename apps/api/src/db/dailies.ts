/**
 * Daily missions ("Misi Harian"). The missions are fixed; what's stored is which
 * ones a player finished on which day, so they start over every morning.
 * Check-in counts as done as soon as the player is there to see the list.
 */
import { and, eq } from 'drizzle-orm';

import { seedDailies } from '@xon/shared/mock';
import type { Daily } from '@xon/shared/types';

import type { Db } from './client';
import { dailyCompletions } from './schema';

const CHECK_IN = 'd-checkin';

/** Today as YYYY-MM-DD in the server's time zone (config.ts sets Asia/Jakarta). */
export function today(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export async function loadDailies(db: Db, playerId: string): Promise<Daily[]> {
  const rows = await db
    .select({ id: dailyCompletions.dailyId })
    .from(dailyCompletions)
    .where(and(eq(dailyCompletions.playerId, playerId), eq(dailyCompletions.day, today())));
  const done = new Set(rows.map((r) => r.id));
  return seedDailies().map((d) => ({ ...d, done: d.id === CHECK_IN || done.has(d.id) }));
}

/** Rows to store for the missions marked done in `dailies`. */
export function completedToday(playerId: string, dailies: Daily[]) {
  return dailies.filter((d) => d.done && d.id !== CHECK_IN).map((d) => ({ playerId, dailyId: d.id, day: today() }));
}
