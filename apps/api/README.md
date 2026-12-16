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
| `npm run dev` | API with auto-restart, in development mode (see below) |
| `npm start` | API without development mode |
| `npm test` | Tests against an in-memory Postgres (PGlite): no database server needed |
| `npm run test:races` | Simultaneous requests against the real Postgres from `.env`, in a temporary database it creates and drops |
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
    dailies.ts        daily missions: per player, per day
  auth.ts             who is calling (x-dev-actor for now), role checks
  errors.ts           Refusal: an error the caller gets to see
  rules/
    engine.ts         execute(): one action in one transaction
    load.ts           which rows each action locks and reads
    slice.ts          loading and locking them
    guards.ts         when an action is refused
    persist.ts        writes back what the reducer changed
  routes/             one file per area; parses the request, calls execute()
drizzle/              generated SQL migrations (committed)
test/
  parity.test.ts      the app's parity scenario through the engine, whole database compared after every step
  flow.test.ts        every endpoint over HTTP, compared with the app's reducer
  refusals.test.ts    everything that must be refused, and changes nothing
  races.test.ts       simultaneous requests (npm run test:races)
  roundtrip / server  seed round-trip, reads, error format
```

## Development mode

There is no login yet (phase 3). In development mode (`npm run dev`) a request says who it's from in a header:

```
x-dev-actor: player:w1        (or  brand:b1  or  admin)
```

```bash
curl -X POST http://localhost:3000/v1/quests/q17/take -H "x-dev-actor: player:w1"
```

Anyone who can reach the server can then act as anyone, so `npm start` ignores the header: reads work, everything
else answers 401. It also leaves out the endpoints marked *dev* below, whose real version needs an outside
provider (OTP, KYC, payments).

## Endpoints

Paths start with `/v1`. Writes answer 204 without a body, or 201 with what's listed.

| Who | Method and path | What |
| --- | --- | --- |
| anyone | GET `/health` (no `/v1`) | `{ ok, db }`, 503 when the database is unreachable |
| anyone | GET `/quests?status=&brandId=` | `Quest[]`, newest first. Unpublished ones only for their brand and admins |
| anyone | GET `/quests/:id` | `Quest` |
| *dev* | POST `/players` | Register a player → `{ playerId }` |
| *dev* | POST `/brands` | Register a brand, into the KYB queue → `{ brandId }` |
| player | PATCH `/me/profile` | City, interests, bio |
| player | PUT `/me/kyc` *(dev)* | Simulated KYC result |
| player | POST `/me/push/toggle` | `{ key }` |
| player | PUT `/me/title-badge` | `{ badge }` |
| player | PUT `/me/target` | Saving target |
| player | POST `/me/withdrawals` | `{ amount, bank }` |
| player | POST `/quests/:id/take` | → `{ pid }` |
| player | POST `/quests/:id/reports` | `{ reason, note }` |
| player | POST `/participations/:pid/objectives/:index/toggle` | Tick a step |
| player | POST `/participations/:pid/proof` | Send proof → `{ checks, ai }` |
| player | DELETE `/participations/:pid` | Give up the slot |
| player | POST `/participations/:pid/dispute` | `{ reason }` → `{ disputeId }` |
| player | POST `/participations/:pid/brand-rating` | `{ rating, comment }` |
| brand | PATCH `/brand` | Profile; `kyb.status: "diproses"` resubmits after a rejection |
| brand | POST `/brand/verifications` *(dev)* | Simulated ownership / 2FA result |
| brand | POST `/brand/topups` *(dev)* | `{ amount, method }`, credited right away |
| brand | PUT `/brand/package` | `{ package }` |
| brand | POST `/quests` | Draft (`status: "draf"`) or publish (`"aktif"`) → `{ questId }` |
| brand | PUT `/quests/:id` | Change or publish a draft |
| brand | POST `/quests/:id/close` | Stop, refund unused escrow |
| brand | DELETE `/quests/:id` | Only if nobody ever took, was invited to or reported it |
| brand | POST `/quests/:id/invites` | `{ playerId }` |
| brand | POST `/participations/:pid/approve` | `{ rating, comment }`, pays the reward |
| brand | POST `/participations/:pid/reject` | `{ reason }` |
| any account | POST `/notifications/read-all`, `/notifications/:id/read` | Own inbox |
| admin | POST `/admin/brands/:id/kyb-decision` | `{ approve, note, block }` |
| admin | POST `/admin/players/:id/kyc-decision` | `{ approve, note }` |
| admin | POST `/admin/quests/:id/decision` | `{ approve, note }` |
| admin | POST `/admin/quests/:id/takedown`, `/dismiss-reports` | `{ note }` |
| admin | POST `/admin/disputes/:id/resolve` | `{ winner, note }` |
| admin | POST `/admin/fraud-flags/:id/action`, `/appeal-decision` | `{ action, note }`, `{ accept, note }` |
| *dev* | POST `/dev/auto-approve` | Run the 48-hour auto-approve now |

Errors always look like `{ "error": { "code", "message", "details"? } }`: 400 malformed request, 401 not signed in,
403 wrong kind of account, 404 not there (or not yours), 409 a business rule says no. For 409 the `code` tells
which (`insufficient_balance`, `cannot_take`, `wrong_status`, …) and `message` is Indonesian text the app can show.

## Design notes

- **Schema.** Plain columns for everything the server filters, joins or sums on; `jsonb` for nested value
  objects that are always read and written whole (KYC/KYB details, proof, auto-check results, reviews).
  Rupiah amounts are `bigint`, timestamps `timestamptz`. Status values stay in Indonesian, as in the app.
- **Business rules.** There is one copy of the rules: the reducer in `@xon/shared`, which the app runs in mock
  mode. The server runs that same reducer on the rows an action needs (`rules/engine.ts`): lock and load them,
  check the guard, reduce, write back the difference, all in one transaction. To add an action: a reducer case,
  a loader in `load.ts`, a guard in `guards.ts`, a route. TypeScript complains when the loader or guard is
  missing; `flow.test.ts` when no endpoint is tested for it.
- **Guards.** The app's screens prevent invalid actions by hiding or disabling buttons. A server can't rely on
  that, so each of those conditions is repeated in `guards.ts`.
- **Locks.** Everything an action may change is locked first, always in the order brand → player → quest →
  participation → the rest. `persist.ts` refuses to write a row that wasn't locked.
- **Ids.** New rows get long random ids; the app's 6-character ones would collide in a shared database.
- **Time.** "Today" (daily limits, missions) is Asia/Jakarta, unless `TZ` is set.
- **Phone access.** With `HOST=0.0.0.0` the API is reachable from a phone on the same Wi-Fi at
  `http://<this PC's IP>:3000`. Windows Firewall may ask to allow Node.js the first time; allow it on private
  networks only.

## Roadmap

1. ✅ Scaffold, schema, migrations, demo seed, health + quest reads, tests
2. ✅ Business rules: every store action as an endpoint, checked against the shared reducer
3. Auth: phone OTP / email + 2FA, sessions, roles (SMS simulated at first)
4. Switch the app to the API area by area (dev-menu switch keeps mock mode)
5. Uploads (proof photos/videos, KTP) and timed jobs (auto-approve, dispute SLA) with pg-boss
6. Admin endpoints (used by the dev menu's admin simulator until Admin XON exists)
