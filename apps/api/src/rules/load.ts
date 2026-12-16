/**
 * Which rows each action needs: everything the reducer case and its guard
 * (guards.ts) look at. The parity test fails when something is missing here.
 */
import { eq, or } from 'drizzle-orm';

import type { Action } from '@xon/shared/actions';

import * as t from '../db/schema';
import type { Slice } from './slice';

/** Actions that only exist in the app: session and demo controls, hydration. */
type AppOnly = 'HYDRATE' | 'ONBOARDED' | 'LOGIN' | 'SWITCH_ROLE' | 'USE_DEMO_ACCOUNTS' | 'LOGOUT' | 'RESTART' | 'RESET';

export type ServerAction = Exclude<Action, { type: AppOnly }>;
export type ServerActionType = ServerAction['type'];
export type ActionOf<T extends ServerActionType> = Extract<ServerAction, { type: T }>;
export type Loader<T extends ServerActionType = ServerActionType> = (s: Slice, a: ActionOf<T>) => Promise<void>;

const player = async (s: Slice, a: { playerId: string }) => void (await s.player(a.playerId));
const work = (s: Slice, a: { pid: string }) => s.work(a.pid);

export const LOAD: { [T in ServerActionType]: Loader<T> } = {
  /* Player: account */
  REGISTER_PLAYER: async () => {},
  SET_PROFILE: player,
  SET_KYC: player,
  TOGGLE_PUSH: player,
  SET_TITLE_BADGE: player,

  /* Player: quests */
  TAKE_QUEST: async (s, a) => {
    const { brandId } = await s.peekQuest(a.questId);
    await s.brand(brandId, 'read');
    await s.player(a.playerId);
    await s.quest(a.questId);
    // The quest's slots, and the player's daily limit
    await s.participations(or(eq(t.participations.questId, a.questId), eq(t.participations.playerId, a.playerId)));
    await s.invites(a.questId, a.playerId);
    await s.actAs(a.playerId);
  },
  TOGGLE_OBJECTIVE: work,
  SUBMIT_PROOF: work,
  CANCEL_PARTICIPATION: work,
  OPEN_DISPUTE: work,
  RATE_BRAND: work,
  REPORT_QUEST: async (s, a) => {
    await s.player(a.playerId, 'read');
    await s.quest(a.questId);
  },
  WITHDRAW: async (s, a) => {
    // The player lock makes withdrawals run one at a time, so the balance can't be spent twice
    await s.player(a.playerId);
    await s.participations(eq(t.participations.playerId, a.playerId));
    await s.readQuests([...new Set(s.state.participations.map((p) => p.questId))]);
    await s.readBrands([...new Set(s.state.quests.map((q) => q.brandId))]);
    await s.withdrawals(a.playerId);
    await s.actAs(a.playerId);
  },
  SET_TARGET: async (s, a) => {
    await s.player(a.playerId);
    await s.target(a.playerId);
  },

  /* Brand. The brand lock makes payments from its balance run one at a time. */
  REGISTER_BRAND: async () => {},
  UPDATE_BRAND: async (s, a) => void (await s.brand(a.brandId)),
  SAVE_QUEST: async (s, a) => {
    await s.brand(a.quest.brandId);
    await s.questsOf(a.quest.brandId);
    await s.brandTx(a.quest.brandId);
  },
  CLOSE_QUEST: (s, a) => s.questAndWork(a.questId),
  DELETE_QUEST: async (s, a) => {
    await s.questAndWork(a.questId);
    await s.reports(a.questId);
    await s.invites(a.questId);
  },
  APPROVE_WORK: work,
  REJECT_WORK: work,
  TOPUP: async (s, a) => void (await s.brand(a.brandId)),
  SET_PACKAGE: async (s, a) => {
    await s.brand(a.brandId);
    await s.brandTx(a.brandId);
  },
  INVITE_PLAYER: async (s, a) => {
    const { brandId } = await s.peekQuest(a.questId);
    await s.brand(brandId);
    await s.player(a.playerId);
    await s.quest(a.questId);
    await s.participations(eq(t.participations.questId, a.questId));
    await s.invites(a.questId, a.playerId);
  },

  /* Admin */
  KYB_DECISION: async (s, a) => void (await s.brand(a.brandId)),
  KYC_DECISION: player,
  QUEST_DECISION: (s, a) => s.questAndWork(a.questId),
  TAKEDOWN_QUEST: async (s, a) => {
    await s.questAndWork(a.questId);
    await s.reports(a.questId);
  },
  DISMISS_REPORTS: async (s, a) => {
    await s.quest(a.questId);
    await s.reports(a.questId);
  },
  RESOLVE_DISPUTE: async (s, a) => {
    const { pid } = await s.peekDispute(a.disputeId);
    await s.work(pid);
    await s.dispute(a.disputeId);
  },
  FRAUD_ACTION: async (s, a) => {
    const { playerId } = await s.peekFraudFlag(a.flagId);
    await s.player(playerId);
    await s.fraudFlag(a.flagId);
  },
  APPEAL_DECISION: async (s, a) => {
    const { playerId } = await s.peekFraudFlag(a.flagId);
    await s.player(playerId);
    await s.fraudFlag(a.flagId);
  },

  /* System */
  AUTO_APPROVE_DUE: async () => {
    throw new Error('AUTO_APPROVE_DUE covers many players; use runAutoApprove()');
  },
  READ_NOTIFS: (s, a) => s.unreadNotifs(a.role, a.to),
  READ_NOTIF: (s, a) => s.notif(a.id),
};
