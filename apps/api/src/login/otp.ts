/** One-time codes by SMS: how players prove a phone number is theirs. */
import { and, eq, gt, lt, sql } from 'drizzle-orm';
import { randomInt } from 'node:crypto';

import type { Db } from '../db/client';
import { otpCodes } from '../db/schema';
import { Refusal, refuse } from '../errors';
import { newId } from '../ids';
import { hashSecret, verifySecret } from './crypto';
import { limit } from './limits';

/** Sends a text message. A provider (SMS or WhatsApp) implements this. */
export type SmsSender = (phone: string, message: string) => Promise<void>;

/** Development: the message shows up in the server's log. */
export const simulatedSms =
  (log: { info: (msg: string) => void }): SmsSender =>
  async (phone, message) =>
    log.info(`SMS (simulated) to ${phone}: ${message}`);

const HOUR = 3600;
const VALID_SECONDS = 5 * 60;
const RESEND_SECONDS = 45;
const MAX_ATTEMPTS = 5;

/** 0812-3456-7890, +62 812 3456 7890 and 812 3456 7890 → 081234567890; null if it isn't an Indonesian mobile number. */
export function normalisePhone(input: string): string | null {
  const national = input.replace(/\D/g, '').replace(/^62/, '').replace(/^0/, '');
  return /^8\d{8,11}$/.test(national) ? `0${national}` : null;
}

export async function sendOtp(db: Db, sms: SmsSender | undefined, phone: string, ip: string) {
  if (!sms) throw new Refusal(503, 'sms_unavailable', 'Kode OTP belum bisa dikirim. Coba lagi nanti.');
  // Per address first, so a blocked sender can't use up somebody else's limits. Phones on
  // mobile data share addresses, hence the wide margin.
  await limit(db, `otp-ip:${ip}`, 100, HOUR);
  await limit(db, `otp-resend:${phone}:${ip}`, 1, RESEND_SECONDS);
  await limit(db, `otp-phone-ip:${phone}:${ip}`, 5, HOUR);
  // Also caps guessing at one number, from anywhere, at 100 of 1.000.000 codes a day
  await limit(db, `otp-phone:${phone}`, 20, 24 * HOUR);

  const otpId = newId('otp');
  const code = String(randomInt(1_000_000)).padStart(6, '0');
  await db.insert(otpCodes).values({ id: otpId, phone, codeHash: await hashSecret(code), attempts: 0, expiresAt: new Date(Date.now() + VALID_SECONDS * 1000) });
  await sms(phone, `${code} adalah kode masuk XON kamu. Berlaku 5 menit. Jangan berikan ke siapa pun, termasuk pihak XON.`);
  return { otpId, code, expiresIn: VALID_SECONDS, resendAfter: RESEND_SECONDS };
}

const expired = () => refuse('code_expired', 'Kode sudah tidak berlaku. Minta kode baru.');

/**
 * Check a code, counting the attempt first so simultaneous guesses count too.
 * Returns the proven number, and how to use the code up, to be called in the
 * transaction that logs in: a code works once, but survives when that fails (say,
 * the number has no account yet).
 */
export async function checkOtp(db: Db, { otpId, code }: { otpId: string; code: string }, ip: string): Promise<{ phone: string; useUp: (tx: Db) => Promise<void> }> {
  await limit(db, `otp-try-ip:${ip}`, 60, HOUR);
  const [row] = await db
    .update(otpCodes)
    .set({ attempts: sql`${otpCodes.attempts} + 1` })
    .where(and(eq(otpCodes.id, otpId), gt(otpCodes.expiresAt, new Date()), lt(otpCodes.attempts, MAX_ATTEMPTS)))
    .returning();
  if (!row) throw expired();
  if (!(await verifySecret(code, row.codeHash))) throw refuse('wrong_code', 'Kode salah', { attemptsLeft: MAX_ATTEMPTS - row.attempts });
  return {
    phone: row.phone,
    useUp: async (tx) => {
      const used = await tx.delete(otpCodes).where(eq(otpCodes.id, otpId)).returning();
      if (!used.length) throw expired();
    },
  };
}
