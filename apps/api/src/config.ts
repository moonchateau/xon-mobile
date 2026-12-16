/**
 * Environment settings, validated once at startup. Values come from the
 * process environment, plus `apps/api/.env` when it exists (see `.env.example`).
 */
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const envFile = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

// "Today" (daily quest and withdrawal limits, daily missions) means today in Jakarta, wherever the server runs
process.env.TZ ??= 'Asia/Jakarta';

const Env = z.object({
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL is missing. Copy apps/api/.env.example to apps/api/.env and fill it in.' })
    .startsWith('postgres', 'DATABASE_URL must be a postgres:// connection string'),
  HOST: z.string().default('0.0.0.0'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:8081')
    .transform((s) => s.split(',').map((o) => o.trim()).filter(Boolean)),
  LOG_LEVEL: z.enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace']).default('info'),
});

export type Config = z.infer<typeof Env>;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const parsed = Env.safeParse(env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Invalid API configuration:\n${lines.join('\n')}`);
  }
  return parsed.data;
}
