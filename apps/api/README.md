# XON API

Node.js backend for the XON app: [Fastify](https://fastify.dev) + PostgreSQL via
[Drizzle ORM](https://orm.drizzle.team). Responses use the domain types from `@xon/shared`, so the app consumes
them unchanged.

## First-time setup

1. Install PostgreSQL (Windows installer from postgresql.org). Keep the default port 5432 and remember the
   password you set for the `postgres` user.
2. Create your settings file and put that password in it:
   ```bash
   cd apps/api
   copy .env.example .env      # Windows (macOS/Linux: cp)
   ```
   Edit `DATABASE_URL` in `.env`. It's git-ignored; never commit it.
3. Create the database, its tables and the demo data:
   ```bash
   npm run db:reset            # = db:migrate (creates the "xon" database if missing) + db:seed
   ```
4. Start the API:
   ```bash
   npm run dev                 # http://localhost:3000, restarts on file changes
   ```
   Check it: http://localhost:3000/health should show `{"ok":true,"db":"up"}`.

## Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | API with auto-restart (tsx watch) |
| `npm start` | API without watching |
| `npm test` | Tests against an in-memory Postgres (PGlite): no database server needed |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run db:generate` | After editing `src/db/schema.ts`: writes a new SQL migration to `drizzle/` (commit it) |
| `npm run db:migrate` | Applies pending migrations (creates the database first if needed) |
| `npm run db:seed` | Replaces all data with the app's demo data (dates are relative to now) |
| `npm run db:reset` | Migrate + seed |
| `npm run db:studio` | Browse the database in Drizzle Studio |

## Layout

```
src/
  index.ts            starts the server (reads config, connects, listens)
  server.ts           buildServer(): plugins, error format, routes (tests use it in-process)
  config.ts           environment settings, validated with zod
  db/
    schema.ts         tables (one per AppState collection)
    mappers.ts        rows ↔ @xon/shared types (Date ↔ ISO string, NULL ↔ absent)
    state.ts          write/read a whole AppState (seed, dev reset, tests)
    client.ts         connection pool, migrations folder
    migrate.ts        npm run db:migrate
    seed.ts           npm run db:seed
  routes/
    quests.ts         GET /v1/quests, GET /v1/quests/:id
drizzle/              generated SQL migrations (committed)
test/                 vitest + PGlite: seed round-trip, HTTP endpoints
```

## Endpoints so far

| Method | Path | Response |
| --- | --- | --- |
| GET | `/health` | `{ ok, db }`, 503 when the database is unreachable |
| GET | `/v1/quests?status=&brandId=` | `Quest[]`, newest first |
| GET | `/v1/quests/:id` | `Quest`, or 404 |

Errors always look like `{ "error": { "code": "not_found" | "bad_request" | "internal" | …, "message": "…" } }`.

## Design notes

- **Schema.** Plain columns for everything the server filters, joins or sums on; `jsonb` for nested value
  objects that are always read and written whole (KYC/KYB details, proof, auto-check results, reviews).
  Rupiah amounts are `bigint`, timestamps `timestamptz`. Status values stay in Indonesian, as in the app.
- **Business rules.** The reducer and selectors in `@xon/shared` (ported 1:1 from the mockup) are the
  specification. Server endpoints implement each action against the database, and tests compare their results
  with the reducer's, the same way `npm run parity` compares the app with the mockup.
- **Phone access.** With `HOST=0.0.0.0` the API is reachable from a phone on the same Wi-Fi at
  `http://<this PC's IP>:3000`. Windows Firewall may ask to allow Node.js the first time; allow it on private
  networks only.

## Roadmap

1. ✅ Scaffold, schema, migrations, demo seed, health + quest reads, tests
2. Business rules: every store action as an endpoint, checked against the shared reducer
3. Auth: phone OTP / email + 2FA, sessions, roles (SMS simulated at first)
4. Switch the app to the API area by area (dev-menu switch keeps mock mode)
5. Uploads (proof photos/videos, KTP) and timed jobs (auto-approve, dispute SLA) with pg-boss
6. Admin endpoints (used by the dev menu's admin simulator until Admin XON exists)
