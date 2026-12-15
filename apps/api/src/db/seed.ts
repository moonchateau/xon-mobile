/**
 * `npm run db:seed`: replaces every table's contents with the demo data the
 * app starts with (`seed()` from @xon/shared, ported 1:1 from the mockup).
 * Dates in the demo data are relative to now, so re-seeding refreshes them.
 */
import { seed } from '@xon/shared/reducer';

import { loadConfig } from '../config';
import { connect } from './client';
import { writeState } from './state';

async function main() {
  const { db, close } = connect(loadConfig().DATABASE_URL);
  try {
    const { auth: _auth, ...data } = seed();
    await writeState(db, data);
    console.log(
      `Seeded ${Object.keys(data.players).length} players, ${Object.keys(data.brands).length} brands, ` +
        `${data.quests.length} quests, ${data.participations.length} participations`,
    );
  } finally {
    await close();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
