/** Development-only controls. */
import type { FastifyPluginAsync } from 'fastify';

import type { Db } from '../db/client';
import { readState, type DataState } from '../db/state';
import { adminOf } from '../auth';
import { runAutoApprove } from '../rules/engine';

export const devRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** Everything in the database, for the admin simulator in the app's dev menu. Admin XON gets its own endpoints (phase 6). */
    app.get('/dev/state', (req): Promise<DataState> => {
      adminOf(req);
      return readState(db);
    });

    /** Run the 48-hour auto-approve now (the app's dev menu has the same button) → { due }. */
    app.post('/dev/auto-approve', async () => ({ due: await runAutoApprove(db) }));
  };
