/** Hashing, random tokens and authenticator codes, all on Node's own crypto. */
import { createHash, createHmac, randomBytes, scrypt, timingSafeEqual, type ScryptOptions } from 'node:crypto';

/* ---------- Passwords and one-time codes ---------- */

const N = 2 ** 15;
const R = 8;
const P = 1;

const derive = (secret: string, salt: Buffer, o: ScryptOptions) =>
  new Promise<Buffer>((resolve, reject) => scrypt(secret.normalize('NFKC'), salt, 32, { ...o, maxmem: 256 * N * R }, (e, key) => (e ? reject(e) : resolve(key))));

/** Deliberately slow (tens of ms), so a leaked table can't be guessed quickly. */
export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await derive(secret, salt, { N, r: R, p: P });
  return ['scrypt', N, R, P, salt.toString('base64'), key.toString('base64')].join('$');
}

export async function verifySecret(secret: string, hash: string): Promise<boolean> {
  const [, n, r, p, salt, key] = hash.split('$');
  const expected = Buffer.from(key, 'base64');
  return timingSafeEqual(await derive(secret, Buffer.from(salt, 'base64'), { N: Number(n), r: Number(r), p: Number(p) }), expected);
}

/* ---------- Session tokens ---------- */

export const newToken = () => randomBytes(32).toString('base64url');
/** Tokens are random, so a plain hash is enough (nothing to guess). */
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

/* ---------- Authenticator codes: TOTP (RFC 6238), 6 digits, 30 s, SHA-1, as Google Authenticator expects ---------- */

const BASE32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
const STEP_MS = 30_000;

export const newTotpSecret = () => Array.from(randomBytes(32), (b) => BASE32[b % 32]).join('');

function fromBase32(s: string): Buffer {
  let bits = '';
  for (const c of s) bits += BASE32.indexOf(c).toString(2).padStart(5, '0');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export const totpStep = (time = Date.now()) => Math.floor(time / STEP_MS);

export function totpCode(secret: string, step = totpStep()): string {
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const mac = createHmac('sha1', fromBase32(secret)).update(counter).digest();
  const n = mac.readUInt32BE(mac[19] & 15) & 0x7fffffff;
  return String(n % 1_000_000).padStart(6, '0');
}

/** The time step this code belongs to, or null if it's wrong. One step early or late is fine (phone clocks drift); `late` allows older ones. */
export function matchTotp(secret: string, code: string, late = 1): number | null {
  const given = Buffer.from(code);
  let match: number | null = null;
  for (let step = totpStep() - late; step <= totpStep() + 1; step++) {
    const expected = Buffer.from(totpCode(secret, step));
    if (given.length === expected.length && timingSafeEqual(given, expected)) match = step;
  }
  return match;
}

/** What the QR code for the authenticator app contains. */
export const totpUrl = (secret: string, email: string) => `otpauth://totp/${encodeURIComponent(`XON:${email}`)}?secret=${secret}&issuer=XON`;
