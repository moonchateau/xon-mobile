/**
 * Who is making the request.
 *
 * Normally that's the session token in `Authorization: Bearer …` (login/sessions.ts).
 * In development mode (`npm run dev`) a request can also simply name an account
 * in the `x-dev-actor` header: `player:w1`, `brand:b1` or `admin`.
 */
import type { FastifyRequest } from 'fastify';

import { ADMIN_NAME } from '@xon/shared/mock';

import { Refusal } from './errors';

export type PlayerActor = { role: 'player'; playerId: string };
export type BrandActor = { role: 'brand'; brandId: string };
/** `name` goes into the admin log. */
export type AdminActor = { role: 'admin'; name: string };
export type Actor = PlayerActor | BrandActor | AdminActor;

export const DEV_ACTOR_HEADER = 'x-dev-actor';

declare module 'fastify' {
  interface FastifyRequest {
    actor: Actor | null;
  }
}

export function parseDevActor(header: string): Actor {
  const [role, id, ...rest] = header.split(':');
  if (role === 'admin' && id === undefined) return { role, name: ADMIN_NAME };
  if (role === 'player' && id && !rest.length) return { role, playerId: id };
  if (role === 'brand' && id && !rest.length) return { role, brandId: id };
  throw new Refusal(401, 'unauthorized', `${DEV_ACTOR_HEADER} must be "player:<id>", "brand:<id>" or "admin"`);
}

function actorOf<R extends Actor['role']>(req: FastifyRequest, role: R): Extract<Actor, { role: R }> {
  if (!req.actor) throw new Refusal(401, 'unauthorized', 'Masuk dulu untuk melanjutkan');
  if (req.actor.role !== role) throw new Refusal(403, 'forbidden', `Hanya untuk akun ${role}`);
  return req.actor as Extract<Actor, { role: R }>;
}

export const playerOf = (req: FastifyRequest) => actorOf(req, 'player');
export const brandOf = (req: FastifyRequest) => actorOf(req, 'brand');
export const adminOf = (req: FastifyRequest) => actorOf(req, 'admin');
export function anyActorOf(req: FastifyRequest): Actor {
  if (!req.actor) throw new Refusal(401, 'unauthorized', 'Masuk dulu untuk melanjutkan');
  return req.actor;
}
