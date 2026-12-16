/**
 * `npm run db:seed`: replaces every table's contents with the demo data the
 * app starts with (`seed()` from @xon/shared, ported 1:1 from the mockup).
 * Dates in the demo data are relative to now, so re-seeding refreshes them.
 */
import { seed } from '@xon/shared/reducer';

import { loadConfig } from '../config';
import { createDemoLogins, DEMO_ADMIN_EMAIL, DEMO_BRAND_EMAIL, DEMO_PASSWORD } from '../login/demo';
import { connect } from './client';
import { writeState } from './state';

async function main() {
  const { DATABASE_URL } = loadConfig();
  if (process.env.NODE_ENV === 'production') throw new Error('Refusing to seed: this deletes all data and creates logins with known passwords');
  const { db, close } = connect(DATABASE_URL);
  try {
    const { auth: _auth, ...data } = seed();
    await writeState(db, data);
    await createDemoLogins(db);
    console.log(
      `Seeded ${Object.keys(data.players).length} players, ${Object.keys(data.brands).length} brands, ` +
        `${data.quests.length} quests, ${data.participations.length} participations`,
    );
    console.log(`Demo logins: ${DEMO_BRAND_EMAIL} (brand), ${DEMO_ADMIN_EMAIL} (admin), password ${DEMO_PASSWORD}`);
  } finally {
    await close();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
