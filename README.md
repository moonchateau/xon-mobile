# XON

XON connects brands with players who do on-site and online quests for a reward. This repository holds every
part of the product:

| Folder | What | Status |
| --- | --- | --- |
| [`apps/mobile`](apps/mobile/README.md) | Mobile app for players and brands (Expo / React Native) | Done; runs on sample data or on the API |
| [`apps/api`](apps/api/README.md) | Backend API (Node.js, Fastify, PostgreSQL) | Rules, login and app connection done; uploads and timed jobs next |
| `apps/admin` | Admin XON web panel | Later |
| `packages/shared` | Code shared by all of them: data types, seed data, formatting, business rules, API contract | Done |

The design and behaviour follow the web mockup at https://moonchateau.github.io/xon-mockup/.

## Getting started

Requirements: Node.js 22 or newer, and (for the API) PostgreSQL.

```bash
npm install        # installs every workspace
npm run mobile     # starts the app; scan the QR code with Expo Go
npm run api        # starts the API (set it up first: apps/api/README.md)
```

See [`apps/mobile/README.md`](apps/mobile/README.md) for running the app on a phone, the hidden dev menu and
the screenshot comparison tooling.
