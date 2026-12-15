/** `npm run dev` / `npm start`: the API server. */
import { loadConfig } from './config';
import { connect } from './db/client';
import { buildServer } from './server';

const config = loadConfig();
const { db, close } = connect(config.DATABASE_URL);

const app = await buildServer({
  db,
  corsOrigins: config.CORS_ORIGINS,
  logger: {
    level: config.LOG_LEVEL,
    transport: process.stdout.isTTY ? { target: 'pino-pretty', options: { translateTime: 'HH:MM:ss', ignore: 'pid,hostname' } } : undefined,
  },
});

const shutdown = async (signal: string) => {
  app.log.info(`${signal} received, shutting down`);
  await app.close();
  await close();
  process.exit(0);
};
process.on('SIGINT', () => void shutdown('SIGINT'));
process.on('SIGTERM', () => void shutdown('SIGTERM'));

await app.listen({ host: config.HOST, port: config.PORT });
