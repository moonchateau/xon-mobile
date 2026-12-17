/**
 * XonApi backed by the local reducer (mock data, persisted to AsyncStorage).
 * Each method dispatches exactly the action the mockup's screen dispatched.
 */
import { DEMO_BRAND, DEMO_PLAYER } from '@xon/shared/mock';
import type { AppState, Quest } from '@xon/shared/types';
import type { Action } from '@xon/shared/actions';
import { uid } from '@xon/shared/format';
import type { AutoCheckService } from '../autoCheck';
import { simulatedBrandVerification } from '../brandVerification';
import type { AdminSimulator, DemoControls, XonApi } from '@xon/shared/api';

type Deps = {
  dispatch: (a: Action) => void;
  getState: () => AppState;
  autoCheck: AutoCheckService;
};

export function createLocalApi({ dispatch, getState, autoCheck }: Deps): XonApi {
  const run = async (a: Action) => {
    dispatch(a);
  };
  return {
    /* Session */
    completeOnboarding: () => run({ type: 'ONBOARDED' }),
    requestOtp: async () => ({}),
    // Mock: any phone + any 6-digit code logs in as the demo player (Masuk.jsx).
    loginPlayer: async () => {
      dispatch({ type: 'LOGIN', role: 'player', playerId: DEMO_PLAYER });
      return { playerId: DEMO_PLAYER, name: getState().players[DEMO_PLAYER].name };
    },
    registerPlayer: async ({ name, phone }) => {
      const id = uid('w');
      dispatch({ type: 'REGISTER_PLAYER', id, name, phone });
      return { playerId: id };
    },
    // Mock: any credentials log in as the demo brand (Kopi Senja).
    loginBrand: async () => {
      dispatch({ type: 'LOGIN', role: 'brand', brandId: DEMO_BRAND });
      return { brandId: DEMO_BRAND, name: getState().brands[DEMO_BRAND].name };
    },
    // Mock: the key printed in the mockup; any 6 digits are right.
    setupTwoFA: async () => ({ secret: 'XON4 7K2Q', url: '' }),
    checkTwoFA: async ({ code }) => {
      await simulatedBrandVerification.verifyTwoFA(code);
    },
    logout: () => run({ type: 'LOGOUT' }),

    /* Player */
    setProfile: (i) => run({ type: 'SET_PROFILE', ...i }),
    setKyc: (i) => run({ type: 'SET_KYC', ...i }),
    togglePush: (i) => run({ type: 'TOGGLE_PUSH', ...i }),
    setTitleBadge: (i) => run({ type: 'SET_TITLE_BADGE', ...i }),
    takeQuest: async ({ questId, playerId }) => {
      const pid = uid('p');
      dispatch({ type: 'TAKE_QUEST', questId, playerId, pid });
      return { pid };
    },
    toggleObjective: (i) => run({ type: 'TOGGLE_OBJECTIVE', ...i }),
    submitProof: async ({ pid, proof }) => {
      const s = getState();
      const p = s.participations.find((x) => x.id === pid);
      const q = p && s.quests.find((x) => x.id === p.questId);
      if (!q) throw new Error(`Unknown participation ${pid}`);
      const { checks, ai } = await autoCheck.run(q.proof, proof);
      dispatch({ type: 'SUBMIT_PROOF', pid, proof, checks, ai });
      return { checks, ai };
    },
    cancelParticipation: (i) => run({ type: 'CANCEL_PARTICIPATION', ...i }),
    openDispute: async ({ pid, reason }) => {
      const id = uid('d');
      dispatch({ type: 'OPEN_DISPUTE', pid, reason, id });
      return { disputeId: id };
    },
    rateBrand: (i) => run({ type: 'RATE_BRAND', ...i }),
    reportQuest: (i) => run({ type: 'REPORT_QUEST', ...i }),
    withdraw: (i) => run({ type: 'WITHDRAW', ...i }),
    setTarget: (i) => run({ type: 'SET_TARGET', ...i }),

    /* Brand */
    registerBrand: async ({ brand }) => {
      const id = uid('b');
      dispatch({ type: 'REGISTER_BRAND', brand: { ...brand, id } });
      return { brandId: id };
    },
    updateBrand: (i) => run({ type: 'UPDATE_BRAND', ...i }),
    saveQuest: async ({ quest }) => {
      const id = quest.id || uid('q');
      dispatch({ type: 'SAVE_QUEST', quest: { ...quest, id } as Quest });
      return { questId: id };
    },
    closeQuest: (i) => run({ type: 'CLOSE_QUEST', ...i }),
    deleteQuest: (i) => run({ type: 'DELETE_QUEST', ...i }),
    approveWork: (i) => run({ type: 'APPROVE_WORK', ...i }),
    rejectWork: (i) => run({ type: 'REJECT_WORK', ...i }),
    topup: (i) => run({ type: 'TOPUP', ...i }),
    setPackage: (i) => run({ type: 'SET_PACKAGE', ...i }),
    invitePlayer: (i) => run({ type: 'INVITE_PLAYER', ...i }),

    /* Notifications */
    readNotifs: (i) => run({ type: 'READ_NOTIFS', ...i }),
    readNotif: (i) => run({ type: 'READ_NOTIF', ...i }),
  };
}

export function createAdminSimulator(dispatch: (a: Action) => void): AdminSimulator {
  const run = async (a: Action) => dispatch(a);
  return {
    kybDecision: (i) => run({ type: 'KYB_DECISION', ...i }),
    kycDecision: (i) => run({ type: 'KYC_DECISION', ...i }),
    questDecision: (i) => run({ type: 'QUEST_DECISION', ...i }),
    takedownQuest: (i) => run({ type: 'TAKEDOWN_QUEST', ...i }),
    dismissReports: (i) => run({ type: 'DISMISS_REPORTS', ...i }),
    resolveDispute: (i) => run({ type: 'RESOLVE_DISPUTE', ...i }),
    fraudAction: (i) => run({ type: 'FRAUD_ACTION', ...i }),
    appealDecision: (i) => run({ type: 'APPEAL_DECISION', ...i }),
  };
}

export function createDemoControls(dispatch: (a: Action) => void): DemoControls {
  const run = async (a: Action) => dispatch(a);
  return {
    switchRole: (i) => run({ type: 'SWITCH_ROLE', ...i }),
    useDemoAccounts: () => run({ type: 'USE_DEMO_ACCOUNTS' }),
    restart: () => run({ type: 'RESTART' }),
    reset: () => run({ type: 'RESET' }),
    runAutoApprove: () => run({ type: 'AUTO_APPROVE_DUE' }),
  };
}
