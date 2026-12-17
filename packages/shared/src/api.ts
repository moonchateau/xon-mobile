/**
 * XonApi — everything the Player and Brand apps can ask the backend to do.
 *
 * One method per mockup action (see src/store/actions.ts), with the same
 * payload minus `type`. Where the mockup generated ids in the screen
 * (`uid('p')` …), the API returns them instead, as a server would.
 *
 * Two implementations: the app's `createLocalApi` (mock data, in-memory reducer) and
 * `createServerClient` in client.ts (apps/api). Both leave the result in the store, so
 * screens don't know which one they talk to. A method rejects when it didn't work,
 * with an `ApiError` whose message can be shown.
 */
import type { AiAssist, AutoChecks, Proof, Quest } from './types';
import type { Action } from './actions';

/** Payload of an action, without its `type`. */
export type Payload<T extends Action['type']> = Omit<Extract<Action, { type: T }>, 'type'>;

export type OtpSent = {
  /** Seconds until another code can be asked for. Not in mock mode. */
  resendAfter?: number;
  /** The code itself, from a development server. */
  devCode?: string;
};

/** The secret an authenticator app holds, with a code it showed for it. */
export type Totp = { secret: string; code: string };

export interface XonApi {
  /* ---------- Session ---------- */
  completeOnboarding(): Promise<void>;
  /** Send an OTP by SMS/WhatsApp. */
  requestOtp(input: { phone: string }): Promise<OtpSent>;
  /** Existing player: phone + OTP. */
  loginPlayer(input: { phone: string; code: string }): Promise<{ playerId: string; name: string }>;
  /** New player: phone + OTP + name. */
  registerPlayer(input: { name: string; phone: string; code: string }): Promise<{ playerId: string }>;
  /** Brand: email + password + 2FA code. */
  loginBrand(input: { email: string; password: string; code: string }): Promise<{ brandId: string; name: string }>;
  /** While registering a brand: a new secret for its authenticator app, and the link that adds it there. */
  setupTwoFA(input: { email: string }): Promise<{ secret: string; url: string }>;
  /** Does the authenticator app show the right code? */
  checkTwoFA(input: Totp): Promise<void>;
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
  registerBrand(input: { brand: Omit<Payload<'REGISTER_BRAND'>['brand'], 'id'>; login: { password: string; totp: Totp } }): Promise<{ brandId: string }>;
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
  kybDecision(input: Payload<'KYB_DECISION'>): Promise<void>;
  kycDecision(input: Payload<'KYC_DECISION'>): Promise<void>;
  questDecision(input: Payload<'QUEST_DECISION'>): Promise<void>;
  takedownQuest(input: Payload<'TAKEDOWN_QUEST'>): Promise<void>;
  dismissReports(input: Payload<'DISMISS_REPORTS'>): Promise<void>;
  resolveDispute(input: Payload<'RESOLVE_DISPUTE'>): Promise<void>;
  fraudAction(input: Payload<'FRAUD_ACTION'>): Promise<void>;
  appealDecision(input: Payload<'APPEAL_DECISION'>): Promise<void>;
}

/** Demo-only controls (the mockup's Panel Demo), used by the dev menu. With the server, only a development server allows them. */
export interface DemoControls {
  switchRole(input: Payload<'SWITCH_ROLE'>): Promise<void>;
  useDemoAccounts(): Promise<void>;
  /** Back to the splash, logged out; data kept. */
  restart(): Promise<void>;
  /** Fresh seed data; keeps you logged in as the demo accounts. Mock mode only. */
  reset(): Promise<void>;
  /** Run the 48-hour auto-approve now (normally a server job). */
  runAutoApprove(): Promise<void>;
}
