/**
 * Brand-side verification during KYB: PIC identity check, brand-ownership
 * proof (put a code in the website DNS/meta or the social bio), and 2FA setup.
 * Simulated with the mockup's timers (auth/DaftarBrand.jsx, brand/KybStatus.jsx).
 */
import type { OwnershipMethod } from '@xon/shared/types';
import { delay } from './delay';

const CODE_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export interface BrandVerificationService {
  /** Code the brand must publish to prove it owns the domain / account. */
  ownershipCode(): string;
  verifyOwnership(input: { method: OwnershipMethod; value: string; code: string }): Promise<{ verified: boolean }>;
  /** KYC of the person in charge (PIC). */
  verifyPic(input: { name: string }): Promise<{ ok: boolean }>;
  /** Confirm the authenticator / OTP code when enabling 2FA. */
  verifyTwoFA(code: string): Promise<{ ok: boolean }>;
}

export const simulatedBrandVerification: BrandVerificationService = {
  ownershipCode() {
    return 'xon-verify-' + Array.from({ length: 6 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join('');
  },
  async verifyOwnership() {
    await delay(1200);
    return { verified: true };
  },
  async verifyPic() {
    await delay(1400);
    return { ok: true };
  },
  async verifyTwoFA() {
    await delay(900);
    return { ok: true };
  },
};
