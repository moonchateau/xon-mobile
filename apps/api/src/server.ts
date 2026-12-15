/**
 * Builds the Fastify app. Kept separate from index.ts so tests can run it
 * in-process (`app.inject`) against a PGlite database.
 */
import cors from '@fastify/cors';
import { sql } from 'drizzle-orm';
import Fastify, { type FastifyError, type FastifyServerOptions } from 'fastify';
import { ZodError } from 'zod';

import type { Db } from './db/client';
import { questRoutes } from './routes/quests';

export type ServerOptions = {
  db: Db;
  corsOrigins?: string[];
  logger?: FastifyServerOptions['logger'];
};

/** Error body for every non-2xx response. */
export type ApiError = { error: { code: string; message: string; details?: unknown } };

export async function buildServer({ db, corsOrigins = [], logger = false }: ServerOptions) {
  const app = Fastify({ logger });

  await app.register(cors, { origin: corsOrigins });

  app.setErrorHandler<FastifyError | ZodError>((err, req, reply) => {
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

  await app.register(questRoutes(db), { prefix: '/v1' });

  return app;
}
