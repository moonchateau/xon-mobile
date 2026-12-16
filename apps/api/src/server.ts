/**
 * Builds the Fastify app. Kept separate from index.ts so tests can run it
 * in-process (`app.inject`) against a PGlite database.
 */
import cors from '@fastify/cors';
import { sql } from 'drizzle-orm';
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import { ZodError } from 'zod';

import { DEV_ACTOR_HEADER, parseDevActor } from './auth';
import type { Db } from './db/client';
import { Refusal, type ApiError } from './errors';
import { adminRoutes } from './routes/admin';
import { brandRoutes, simulatedBrandRoutes } from './routes/brands';
import { devRoutes } from './routes/dev';
import { notificationRoutes } from './routes/notifications';
import { participationRoutes } from './routes/participations';
import { playerRoutes, simulatedPlayerRoutes } from './routes/players';
import { questRoutes } from './routes/quests';

export type ServerOptions = {
  db: Db;
  corsOrigins?: string[];
  logger?: FastifyServerOptions['logger'];
  /**
   * Development mode: callers may name themselves in `x-dev-actor`, and steps
   * that need an outside provider (OTP, KYC, payments) are simulated. Anyone who
   * can reach the server can then act as anyone, so it's off unless asked for.
   */
  dev?: boolean;
};

export async function buildServer({ db, corsOrigins = [], logger = false, dev = false }: ServerOptions) {
  const app = Fastify({ logger });

  await app.register(cors, { origin: corsOrigins, methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] });

  app.decorateRequest('actor', null);
  if (dev) {
    app.addHook('onRequest', async (req) => {
      const header = req.headers[DEV_ACTOR_HEADER];
      if (typeof header === 'string') req.actor = parseDevActor(header);
    });
  }

  app.setErrorHandler<FastifyError | ZodError | Refusal>((err, req, reply) => {
    if (err instanceof Refusal) {
      const { code, message, details } = err;
      return reply.status(err.status).send({ error: { code, message, details } } satisfies ApiError);
    }
    if (err instanceof ZodError) {
      return reply.status(400).send({ error: { code: 'bad_request', message: 'Invalid request', details: err.issues } } satisfies ApiError);
    }
    const status = err.statusCode && err.statusCode < 500 ? err.statusCode : 500;
    if (status === 500) req.log.error(err);
    return reply.status(status).send({ error: { code: status === 500 ? 'internal' : 'error', message: status === 500 ? 'Internal server error' : err.message } } satisfies ApiError);
  });

  app.setNotFoundHandler((req, reply) => reply.status(404).send({ error: { code: 'not_found', message: `No route ${req.method} ${req.url}` } } satisfies ApiError));

  app.get('/health', async (_req, reply) => {
    try {
      await db.execute(sql`select 1`);
      return { ok: true, db: 'up' };
    } catch {
      return reply.status(503).send({ ok: false, db: 'down' });
    }
  });

  const routes = [questRoutes, participationRoutes, playerRoutes, brandRoutes, adminRoutes, notificationRoutes];
  if (dev) routes.push(simulatedPlayerRoutes, simulatedBrandRoutes, devRoutes);
  for (const r of routes) await app.register(r(db), { prefix: '/v1' });

  return app;
}
