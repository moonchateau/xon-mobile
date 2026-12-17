/** `npm run dev` / `npm start`: the API server. */
import { loadConfig } from './config';
import { connect } from './db/client';
import { runAutoApprove } from './rules/engine';
import { buildServer } from './server';

const config = loadConfig();
// Passed by `npm run dev` only, so a missing setting can't put a deployed server in this mode
const dev = process.argv.includes('--dev');
if (dev && process.env.NODE_ENV === 'production') throw new Error('--dev cannot be used with NODE_ENV=production');
const { db, close } = connect(config.DATABASE_URL);

const app = await buildServer({
  db,
  corsOrigins: config.CORS_ORIGINS,
  dev,
  logger: {
    level: config.LOG_LEVEL,
    transport: process.stdout.isTTY ? { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } } : undefined,
  },
});

// Work nobody reviewed within 48 hours. Safe to run twice at once (each is checked again
// on the locked row). Phase 5 moves this to a job queue, with the other timed jobs.
const AUTO_APPROVE_EVERY_MS = 60_000;
const autoApprove = () => runAutoApprove(db).catch((e: unknown) => app.log.error(e, 'auto-approve failed'));
const timer = setInterval(autoApprove, AUTO_APPROVE_EVERY_MS);

const shutdown = async (signal: string) => {
  app.log.info(`${signal} received, shutting down`);
  clearInterval(timer);
  await app.close();
  await close();
  process.exit(0);
};
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await app.listen({ host: config.HOST, port: config.PORT });
void autoApprove();
if (dev) app.log.warn('Development mode: anyone who can reach this server can act as any account (x-dev-actor header)');
