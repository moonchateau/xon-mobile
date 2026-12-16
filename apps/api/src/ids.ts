import { randomBytes } from 'node:crypto';

/** Same prefixes as the app's `uid()` (p…, q…, bt…), but long enough to never collide in a shared database. */
export const newId = (prefix: string) => `${prefix}_${randomBytes(10).toString('hex')}`;
