/**
 * Port of the selector hooks at the bottom of AppStore.jsx, as pure functions
 * of state (so they can be tested and reused server-side). The React hooks with
 * the mockup's names live in AppStore.tsx and just memoise these.
 */
import { RULES, brandQuota, levelIdx, levelOf } from './mock';
import type { AppState, Participation, Quest, Role } from './types';
import { CHANGES } from './changes';
import { isToday, lewatTenggat } from './format';

export type CanTake =
  | { ok: true }
  | { ok: false; reason: 'closed' | 'taken' | 'blocked' | 'kyc' | 'level' | 'full' | 'limit' | 'expired' | 'filter'; label: string };

/** Current accounts (`useMe`). */
export function selectMe(state: AppState) {
  return {
    player: state.players[state.auth.playerId],
    brand: state.brands[state.auth.brandId],
    playerId: state.auth.playerId,
    brandId: state.auth.brandId,
  };
}

/** `useQuestHelpers` */
export function selectQuestHelpers(state: AppState) {
  const meP = state.auth.playerId;
  const filled = (q: Quest) => q.baseFilled + state.participations.filter((p) => p.questId === q.id).length;
  const participantsOf = (qid: string) => state.participations.filter((p) => p.questId === qid);
  const myParticipation = (qid: string) => state.participations.find((p) => p.questId === qid && p.playerId === meP);
  const quest = (id: string) => state.quests.find((q) => q.id === id);
  const participation = (id: string) => state.participations.find((p) => p.id === id);
  const brandOf = (q: Quest) => state.brands[q.brandId];
  const playerOf = (id: string) => state.players[id];
  const takenToday = state.participations.filter((p) => p.playerId === meP && isToday(p.takenAt)).length;
  const invitedTo = (qid: string) => state.invites.find((i) => i.questId === qid && i.playerId === meP);
  /** Can the current player take this quest? */
  const canTake = (q: Quest): CanTake => {
    const pl = state.players[meP];
    if (q.status !== 'aktif') return { ok: false, reason: 'closed', label: 'Quest tidak aktif' };
    if (CHANGES.enforceEndDate && !myParticipation(q.id) && lewatTenggat(q.endDate)) return { ok: false, reason: 'expired', label: 'Quest sudah berakhir' };
    if (myParticipation(q.id)) return { ok: false, reason: 'taken', label: 'Sudah diambil' };
    if (pl.blocked) return { ok: false, reason: 'blocked', label: 'Akun diblokir' };
    if (pl.kyc?.status !== 'lolos') return { ok: false, reason: 'kyc', label: 'Verifikasi identitas dulu' };
    if (levelIdx(levelOf(pl.xp).id) < levelIdx(q.minLevel)) return { ok: false, reason: 'level', label: 'Level belum cukup' };
    const { city = '', minRating = 0 } = (CHANGES.enforcePlayerFilter && !invitedTo(q.id) && q.playerFilter) || {};
    if (city && pl.city !== city) return { ok: false, reason: 'filter', label: `Khusus player di ${city}` };
    if (pl.rating < minRating) return { ok: false, reason: 'filter', label: `Butuh rating ≥ ${String(minRating).replace('.', ',')}` };
    if (filled(q) >= q.slots) return { ok: false, reason: 'full', label: 'Slot penuh' };
    if (takenToday >= RULES.dailyQuestLimit) return { ok: false, reason: 'limit', label: 'Batas quest harian tercapai' };
    return { ok: true };
  };
  return { filled, participantsOf, myParticipation, quest, participation, brandOf, playerOf, canTake, takenToday, invitedTo };
}

export type PlayerTx = { id: string; type: 'in' | 'out'; label: string; sub: string; amount: number; date: string };

/** `usePlayerFinance` */
export function selectPlayerFinance(state: AppState, playerId?: string) {
  const id = playerId || state.auth.playerId;
  const payments: PlayerTx[] = state.participations
    .filter((p) => p.playerId === id && p.status === 'selesai' && p.paidAt)
    .map((p) => {
      const q = state.quests.find((x) => x.id === p.questId)!;
      return { id: p.id, type: 'in', label: q.title, sub: state.brands[q.brandId].name, amount: q.reward, date: p.paidAt! };
    });
  const outs: PlayerTx[] = state.withdrawals
    .filter((w) => w.playerId === id)
    .map((w) => ({ id: w.id, type: 'out', label: 'Tarik saldo', sub: w.bank, amount: w.amount, date: w.date }));
  const tx = [...payments, ...outs].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  const totalIn = payments.reduce((s, x) => s + x.amount, 0);
  const totalOut = outs.reduce((s, x) => s + x.amount, 0);
  const pendingList = state.participations
    .filter((p) => p.playerId === id && ['berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status))
    .map((p) => ({ p, q: state.quests.find((q) => q.id === p.questId) }));
  const pending = pendingList.reduce((s, x) => s + (x.q?.reward || 0), 0);
  const t = state.targets[id];
  const targetSaved = t ? payments.filter((x) => new Date(x.date) >= new Date(t.createdAt)).reduce((s, x) => s + x.amount, 0) : 0;
  const monthStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  const thisMonth = payments.filter((x) => new Date(x.date) >= monthStart).reduce((s, x) => s + x.amount, 0);
  const withdrawnToday = outs.filter((x) => isToday(x.date)).reduce((s, x) => s + x.amount, 0);
  const avgPay = payments.length ? totalIn / payments.length : 150000;
  return { tx, payments, balance: totalIn - totalOut, totalIn, pending, pendingList, target: t, targetSaved, thisMonth, avgPay, withdrawnToday };
}

/** `useBrandFinance` */
export function selectBrandFinance(state: AppState, brandId?: string) {
  const id = brandId || state.auth.brandId;
  const tx = state.brandTx.filter((t) => t.brandId === id);
  const balance = tx.reduce((s, t) => s + t.amount, 0);
  const mine = state.quests.filter((q) => q.brandId === id);
  const funded = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status) && q.funded);
  const paidFor = (qid: string) => state.participations.filter((p) => p.questId === qid && p.status === 'selesai').length;
  const held = funded.reduce((s, q) => s + (q.slots - paidFor(q.id)) * q.reward, 0);
  const paidOut = state.participations
    .filter((p) => p.status === 'selesai' && mine.some((q) => q.id === p.questId))
    .reduce((s, p) => s + mine.find((q) => q.id === p.questId)!.reward, 0);
  const fees = -tx.filter((t) => t.type === 'fee').reduce((s, t) => s + t.amount, 0);
  const activeCount = mine.filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status)).length;
  const quota = brandQuota(state.brands[id]);
  return { tx, balance, held, paidOut, fees, activeCount, quota };
}

/** `useBrandSubmissions` — submissions on the current brand's quests. */
export function selectBrandSubmissions(state: AppState, brandId?: string): Participation[] {
  const id = brandId || state.auth.brandId;
  const qids = new Set(state.quests.filter((q) => q.brandId === id).map((q) => q.id));
  return state.participations.filter((p) => qids.has(p.questId));
}

/** `useAdminStats` — admin queues. The mobile app only uses these in the dev menu. */
export function selectAdminStats(state: AppState) {
  const kybQueue = Object.values(state.brands).filter((b) => b.kyb?.status === 'diproses');
  const kycQueue = Object.values(state.players).filter((p) => p.kyc?.status === 'diproses');
  const questQueue = state.quests.filter((q) => q.status === 'ditinjau_admin');
  const openReports = state.reports.filter((r) => r.status === 'terbuka');
  const reportedQuests = [...new Set(openReports.map((r) => r.questId))].map((id) => state.quests.find((q) => q.id === id)).filter(Boolean) as Quest[];
  const openDisputes = state.disputes.filter((d) => d.status === 'terbuka');
  const openFlags = state.fraudFlags.filter((f) => f.status === 'terbuka');
  const appeals = state.fraudFlags.filter((f) => f.appeal?.status === 'menunggu');
  const escrowHeld = state.quests
    .filter((q) => ['aktif', 'ditinjau_admin'].includes(q.status) && q.funded)
    .reduce((s, q) => s + (q.slots - state.participations.filter((p) => p.questId === q.id && p.status === 'selesai').length) * q.reward, 0);
  const payouts = state.participations.filter((p) => p.status === 'selesai' && p.paidAt);
  const payoutTotal = payouts.reduce((s, p) => s + (state.quests.find((q) => q.id === p.questId)?.reward || 0), 0);
  const feeRevenue = -state.brandTx.filter((t) => t.type === 'fee').reduce((s, t) => s + t.amount, 0);
  const packageRevenue = -state.brandTx.filter((t) => t.type === 'paket').reduce((s, t) => s + t.amount, 0);
  const suspicious = state.withdrawals.filter((w) => w.suspicious);
  return {
    kybQueue,
    kycQueue,
    questQueue,
    openReports,
    reportedQuests,
    openDisputes,
    openFlags,
    appeals,
    escrowHeld,
    payouts,
    payoutTotal,
    feeRevenue,
    packageRevenue,
    suspicious,
  };
}

/** `useUnread` */
export function selectUnread(state: AppState, role: Role) {
  const to = role === 'player' ? state.auth.playerId : role === 'brand' ? state.auth.brandId : 'admin';
  return state.notifs.filter((n) => n.role === role && n.to === to && !n.read).length;
}
