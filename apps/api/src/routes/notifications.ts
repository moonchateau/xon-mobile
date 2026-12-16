/** The caller's inbox (player, brand or admin). */
import type { FastifyPluginAsync } from 'fastify';

import { anyActorOf } from '../auth';
import type { Db } from '../db/client';
import { execute } from '../rules/engine';
import { inboxOf } from '../rules/guards';
import { IdParams } from './body';

export const notificationRoutes =
  (db: Db): FastifyPluginAsync =>
  async (app) => {
    app.post('/notifications/read-all', async (req, reply) => {
      const actor = anyActorOf(req);
      await execute(db, { type: 'READ_NOTIFS', role: actor.role, to: inboxOf(actor) }, actor);
      return reply.status(204).send();
    });
    app.post('/notifications/:id/read', async (req, reply) => {
      const actor = anyActorOf(req);
      await execute(db, { type: 'READ_NOTIF', id: IdParams.parse(req.params).id }, actor);
      return reply.status(204).send();
    });
  };
