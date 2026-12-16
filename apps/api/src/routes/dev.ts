/** Development-only controls. */
import type { FastifyPluginAsync } from 'fastify';

import type { Db } from '../db/client';
import { runAutoApprove } from '../rules/engine';

export const devRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    /** Run the 48-hour auto-approve now (the app's dev menu has the same button) → { due }. */
    app.post('/dev/auto-approve', async () => ({ due: await runAutoApprove(db) }));
  };
