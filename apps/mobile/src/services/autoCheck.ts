/**
 * Automatic proof checks run before proof reaches the brand: GPS radius,
 * capture time inside the quest period, duplicate-photo hash, and an AI
 * completeness score. Belongs on the server eventually; the mockup computes it
 * in the screen (player/Kerjakan.jsx `afterChecks`); see @xon/shared/autoCheck.
 */
import { simulateAutoChecks } from '@xon/shared/autoCheck';
import type { AiAssist, AutoChecks, Proof, ProofNeed } from '@xon/shared/types';

export interface AutoCheckService {
  /** Labels for the "Cek otomatis…" progress list, in order. */
  steps(need: ProofNeed): string[];
  run(need: ProofNeed, proof: Proof): Promise<{ checks: AutoChecks; ai: AiAssist }>;
}

export const simulatedAutoCheck: AutoCheckService = {
  steps(need) {
    return [need.gps ? 'Radius GPS' : null, 'Waktu pengambilan', 'Hash foto duplikat', 'Kelengkapan bukti (AI)'].filter(Boolean) as string[];
  },
  async run(need) {
    return simulateAutoChecks(need);
  },
};
