/**
 * XonApi — everything the Player and Brand apps can ask the backend to do.
 *
 * One method per mockup action (see src/store/actions.ts), with the same
 * payload minus `type`. Where the mockup generated ids in the screen
 * (`uid('p')` …), the API returns them instead, as a server would.
 *
 * Today `createLocalApi` implements this against the in-memory reducer. A
 * backend client implements the same interface: call the endpoint, then
 * update the local store from the response (or dispatch `HYDRATE` with a fresh
 * snapshot), so screens don't change.
 */
import type { AiAssist, AutoChecks, Proof, Quest } from '@/data/types';
import type { Action } from '@/store/actions';

/** Payload of an action, without its `type`. */
export type Payload<T extends Action['type']> = Omit<Extract<Action, { type: T }>, 'type'>;

export interface XonApi {
  /* ---------- Session ---------- */
  completeOnboarding(): Promise<void>;
  /** Send an OTP by SMS/WhatsApp. */
  requestOtp(input: { phone: string }): Promise<void>;
  /** Existing player: phone + OTP. */
  loginPlayer(input: { phone: string; code: string }): Promise<{ playerId: string }>;
  /** New player: phone + OTP + name. */
  registerPlayer(input: { name: string; phone: string; code: string }): Promise<{ playerId: string }>;
  /** Brand: email + password + 2FA code. */
  loginBrand(input: { email: string; password: string; code: string }): Promise<{ brandId: string }>;
  logout(): Promise<void>;

  /* ---------- Player ---------- */
  setProfile(input: Payload<'SET_PROFILE'>): Promise<void>;
  setKyc(input: Payload<'SET_KYC'>): Promise<void>;
  togglePush(input: Payload<'TOGGLE_PUSH'>): Promise<void>;
  setTitleBadge(input: Payload<'SET_TITLE_BADGE'>): Promise<void>;
  takeQuest(input: { questId: string; playerId: string }): Promise<{ pid: string }>;
  toggleObjective(input: Payload<'TOGGLE_OBJECTIVE'>): Promise<void>;
  /** Uploads proof; the backend runs the auto-checks and returns their result. */
  submitProof(input: { pid: string; proof: Proof }): Promise<{ checks: AutoChecks; ai: AiAssist }>;
  cancelParticipation(input: Payload<'CANCEL_PARTICIPATION'>): Promise<void>;
  openDispute(input: { pid: string; reason: string }): Promise<{ disputeId: string }>;
  rateBrand(input: Payload<'RATE_BRAND'>): Promise<void>;
  reportQuest(input: Payload<'REPORT_QUEST'>): Promise<void>;
  withdraw(input: Payload<'WITHDRAW'>): Promise<void>;
  setTarget(input: Payload<'SET_TARGET'>): Promise<void>;

  /* ---------- Brand ---------- */
  registerBrand(input: { brand: Omit<Payload<'REGISTER_BRAND'>['brand'], 'id'> }): Promise<{ brandId: string }>;
  updateBrand(input: Payload<'UPDATE_BRAND'>): Promise<void>;
  /** Create (no `id`) or update a quest. Publishing funds escrow + the 5% fee. */
  saveQuest(input: { quest: Omit<Quest, 'id'> & { id?: string } }): Promise<{ questId: string }>;
  closeQuest(input: Payload<'CLOSE_QUEST'>): Promise<void>;
  deleteQuest(input: Payload<'DELETE_QUEST'>): Promise<void>;
  approveWork(input: Payload<'APPROVE_WORK'>): Promise<void>;
  rejectWork(input: Payload<'REJECT_WORK'>): Promise<void>;
  topup(input: Payload<'TOPUP'>): Promise<void>;
  setPackage(input: Payload<'SET_PACKAGE'>): Promise<void>;
  invitePlayer(input: Payload<'INVITE_PLAYER'>): Promise<void>;

  /* ---------- Notifications ---------- */
  readNotifs(input: Payload<'READ_NOTIFS'>): Promise<void>;
  readNotif(input: Payload<'READ_NOTIF'>): Promise<void>;
}

/**
 * Decisions that belong to the Admin XON web app. The mobile app only uses
 * these from the hidden dev menu, to simulate an admin acting.
 */
export interface AdminSimulator {
  kybDecision(input: Payload<'KYB_DECISION'>): void;
  kycDecision(input: Payload<'KYC_DECISION'>): void;
  questDecision(input: Payload<'QUEST_DECISION'>): void;
  takedownQuest(input: Payload<'TAKEDOWN_QUEST'>): void;
  dismissReports(input: Payload<'DISMISS_REPORTS'>): void;
  resolveDispute(input: Payload<'RESOLVE_DISPUTE'>): void;
  fraudAction(input: Payload<'FRAUD_ACTION'>): void;
  appealDecision(input: Payload<'APPEAL_DECISION'>): void;
}

/** Demo-only controls (the mockup's Panel Demo), used by the dev menu. */
export interface DemoControls {
  switchRole(input: Payload<'SWITCH_ROLE'>): void;
  useDemoAccounts(): void;
  /** Back to the splash, logged out; data kept. */
  restart(): void;
  /** Fresh seed data; keeps you logged in as the demo accounts. */
  reset(): void;
  /** Run the 48-hour auto-approve now (normally a server job). */
  runAutoApprove(): void;
}
