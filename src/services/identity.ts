/**
 * Player identity verification (KYC): KTP photo + OCR, NIK check against the
 * population registry, liveness selfie, and a same-name bank account check.
 * The mockup simulates each step with timers (screens/player/Kyc.jsx). A real
 * implementation would wrap a KYC SDK (e.g. a Dukcapil-connected provider) and
 * a bank account-inquiry API.
 */
import { delay } from './delay';

export type KtpScan = { nik: string; name?: string; dob: string };
export type NikCheck = { ok: boolean };
export type LivenessResult = { ok: boolean; score: number };
export type BankCheck = { ownerName: string; match: boolean };

/** Liveness prompts shown one after another (steps 1–3); step 4 = matched. */
export const LIVENESS_STEPS = 3;

export interface IdentityService {
  /** Capture the KTP photo and read its fields. */
  scanKtp(): Promise<KtpScan>;
  /** Check NIK + name + date of birth against the registry. */
  checkNik(input: { nik: string; name: string; dob: string }): Promise<NikCheck>;
  /** Run the liveness selfie. `onStep(1..3)` fires as each prompt is shown. */
  runLiveness(onStep: (step: number) => void): Promise<LivenessResult>;
  /** Look up the account holder's name and compare it with the KTP name. */
  checkBankAccount(input: { bank: string; number: string; ktpName: string; simulateMismatch?: boolean }): Promise<BankCheck>;
}

/** NIK shown after verification: first 4 + 8 dots + last 4 (Kyc.jsx `finish`). */
export const maskNik = (nik: string) => {
  const d = nik.replace(/\s/g, '');
  return d.slice(0, 4) + '••••••••' + d.slice(-4);
};

export const simulatedIdentity: IdentityService = {
  async scanKtp() {
    // The mockup pre-fills these fields after the KTP photo.
    return { nik: '3175 0914 0500 0007', dob: '2000-05-14' };
  },
  async checkNik() {
    await delay(1300);
    return { ok: true };
  },
  async runLiveness(onStep) {
    for (let step = 1; step <= LIVENESS_STEPS; step++) {
      onStep(step);
      await delay(900);
    }
    return { ok: true, score: 97 };
  },
  async checkBankAccount({ ktpName, simulateMismatch }) {
    await delay(1300);
    return simulateMismatch ? { ownerName: 'BUDI HARTONO', match: false } : { ownerName: ktpName.toUpperCase(), match: true };
  },
};
