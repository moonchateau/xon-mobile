/**
 * Every action the reducer understands — same names and payloads as the
 * mockup's `dispatch({ type: … })` calls. Screens don't dispatch these
 * directly: they call `XonApi` (src/services/api), which maps 1:1 onto them.
 */
import type { AiAssist, AppState, AutoChecks, Brand, Kyc, PackageId, Player, Proof, Quest, Role, SavingTarget } from '@/data/types';

export type Action =
  /* Auth & session */
  | { type: 'ONBOARDED' }
  | { type: 'LOGIN'; role: Role; playerId?: string; brandId?: string }
  | { type: 'SWITCH_ROLE'; role: Role }
  | { type: 'USE_DEMO_ACCOUNTS' }
  | { type: 'LOGOUT' }
  | { type: 'RESTART' }
  | { type: 'RESET' }
  /* Player: account */
  | { type: 'REGISTER_PLAYER'; id: string; name: string; phone: string }
  | { type: 'SET_PROFILE'; playerId: string; data: Partial<Player> }
  | { type: 'SET_KYC'; playerId: string; kyc: Partial<Kyc> & { name?: string } }
  | { type: 'TOGGLE_PUSH'; playerId: string; key: 'quest' | 'review' | 'wallet' | 'promo' }
  | { type: 'SET_TITLE_BADGE'; playerId: string; badge: string }
  /* Player: quests */
  | { type: 'TAKE_QUEST'; questId: string; playerId: string; pid?: string }
  | { type: 'TOGGLE_OBJECTIVE'; pid: string; index: number }
  | { type: 'SUBMIT_PROOF'; pid: string; proof: Proof; checks: AutoChecks; ai: AiAssist }
  | { type: 'CANCEL_PARTICIPATION'; pid: string }
  | { type: 'OPEN_DISPUTE'; pid: string; reason: string; id?: string }
  | { type: 'RATE_BRAND'; pid: string; rating: number; comment: string }
  | { type: 'REPORT_QUEST'; questId: string; playerId: string; reason: string; note: string }
  | { type: 'WITHDRAW'; playerId: string; amount: number; bank: string }
  | { type: 'SET_TARGET'; playerId: string; target: SavingTarget }
  /* Brand */
  | { type: 'REGISTER_BRAND'; brand: Partial<Brand> & Pick<Brand, 'id' | 'name' | 'industry' | 'kyb'> }
  | { type: 'UPDATE_BRAND'; brandId: string; data: Partial<Omit<Brand, 'kyb'>> & { kyb?: Partial<Brand['kyb']> } }
  | { type: 'SAVE_QUEST'; quest: Quest }
  | { type: 'CLOSE_QUEST'; questId: string }
  | { type: 'DELETE_QUEST'; questId: string }
  | { type: 'APPROVE_WORK'; pid: string; rating: number | null; comment: string }
  | { type: 'REJECT_WORK'; pid: string; reason: string }
  | { type: 'TOPUP'; brandId: string; amount: number; method: string }
  | { type: 'SET_PACKAGE'; brandId: string; package: PackageId }
  | { type: 'INVITE_PLAYER'; questId: string; playerId: string }
  /* Admin decisions (Admin XON web app; simulated from the dev menu here) */
  | { type: 'KYB_DECISION'; brandId: string; approve: boolean; note?: string; block?: boolean }
  | { type: 'KYC_DECISION'; playerId: string; approve: boolean; note?: string }
  | { type: 'QUEST_DECISION'; questId: string; approve: boolean; note?: string }
  | { type: 'TAKEDOWN_QUEST'; questId: string; note: string }
  | { type: 'DISMISS_REPORTS'; questId: string; note?: string }
  | { type: 'RESOLVE_DISPUTE'; disputeId: string; winner: 'player' | 'brand'; note: string }
  | { type: 'FRAUD_ACTION'; flagId: string; action: 'blokir' | 'aman'; note?: string }
  | { type: 'APPEAL_DECISION'; flagId: string; accept: boolean; note?: string }
  /* System */
  | { type: 'AUTO_APPROVE_DUE' }
  | { type: 'READ_NOTIFS'; role: Role; to: string }
  | { type: 'READ_NOTIF'; id: string }
  /** Replace the whole state (hydration from storage, or a server snapshot). */
  | { type: 'HYDRATE'; state: AppState };

export type ActionType = Action['type'];
