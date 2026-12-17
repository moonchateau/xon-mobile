# XON monorepo

npm workspaces. Each app has its own instructions; read them before working there.

| Folder | What | Instructions |
| --- | --- | --- |
| `apps/mobile` | Expo / React Native app (Player + Brand), runs in Expo Go | `apps/mobile/AGENTS.md` |
| `apps/api` | Node.js backend (Fastify, PostgreSQL via Drizzle) | `apps/api/README.md` |
| `packages/shared` | `@xon/shared`: data types, seed data, formatting, reducer + selectors (the business rules), API contract | this file |

## Rules

- `d:\id-jobstreet` is the web mockup, a **read-only reference**. Never modify it.
- One copy of `react` / `react-native` in the whole repo (Expo requirement). After installing anything, check
  `npm why react-native` shows a single version.
- Install mobile dependencies from `apps/mobile` with `npx expo install <pkg>` (SDK-compatible versions).
  Other workspaces: `npm install <pkg> -w apps/api` (or `-w packages/shared`) from the repo root.
- `packages/shared` is plain TypeScript with no React Native or Node-only imports, so the app, the API and the
  future admin web can all use it. It has no build step: Metro, tsx and esbuild read the `.ts` sources through
  the `exports` map in its `package.json`.
- The business rules live in `packages/shared/src/reducer.ts` and `selectors.ts`, ported 1:1 from the mockup.
  `npm run parity` checks them against the mockup's own JS and must stay green. The API runs this same reducer
  inside a database transaction (`apps/api/src/rules`), so never write a rule a second time on the server.
- The app reaches the server only through `packages/shared/src/client.ts`; what an account may see is decided in
  `apps/api/src/routes/snapshot.ts`. A new field with personal data needs a check in `apps/api/test/snapshot.test.ts`.
- Rules that should differ from the mockup get a switch in `packages/shared/src/changes.ts` (the parity script turns
  them off) and a test in `apps/api/test/changes.test.ts`. Only add one when the user decided it.

## Commands (from the repo root)

```bash
npm install            # all workspaces
npm run mobile         # Expo dev server for the app
npm run api            # API dev server
npm run typecheck      # every workspace
npm run lint           # every workspace that has a linter
npm test               # every workspace that has tests (API: in-memory Postgres)
npm run parity         # shared rules vs. the mockup
npm run test:races -w apps/api   # after touching locks or money: simultaneous requests on real Postgres
npm run e2e -w apps/mobile       # app + API end to end; needs both running, see the top of scripts/e2e/run.mjs
```
