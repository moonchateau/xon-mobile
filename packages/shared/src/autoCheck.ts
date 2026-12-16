/**
 * The mockup's automatic proof checks (player/Kerjakan.jsx `afterChecks`): always
 * clean, with AI notes listing what the quest asked for. Used by the app's mock
 * mode and by the API until real checks (photo hash, capture time) exist.
 */
import type { AiAssist, AutoChecks, ProofNeed } from './types';

export function simulateAutoChecks(need: ProofNeed): { checks: AutoChecks; ai: AiAssist } {
  const checks: AutoChecks = { gps: need.gps ? 'lolos' : 'n/a', waktu: 'lolos', duplikat: 'lolos' };
  const parts = [need.photo && 'foto', need.video && 'video', need.gps && 'GPS', need.text && 'teks', need.link && 'tautan'].filter(Boolean).join(', ');
  const ai: AiAssist = { score: 92, notes: ['Foto unik (tidak ada duplikat)', `Bukti lengkap: ${parts}`, 'Sesuai contoh bukti'] };
  return { checks, ai };
}
