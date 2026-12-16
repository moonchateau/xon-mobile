/**
 * What the app's screens prevent by hiding or disabling buttons, the server has
 * to refuse: wrong owner, wrong status, not enough balance, limits reached. Each
 * guard runs on the locked rows, right before the reducer.
 *
 * Someone else's quest or work is "not found" rather than "forbidden", so ids
 * can't be probed.
 */
import { rupiah, usia } from '@xon/shared/format';
import { BADGES, RULES, brandQuota, moderate, packageById } from '@xon/shared/mock';
import { selectBrandFinance, selectPlayerFinance, selectQuestHelpers } from '@xon/shared/selectors';
import type { AppState, Participation, Quest } from '@xon/shared/types';

import type { Actor } from '../auth';
import { Refusal, notFound, refuse } from '../errors';
import type { ActionOf, ServerActionType } from './load';

/** Top-ups start at this amount (b/topup.tsx). */
export const MIN_TOPUP = 100_000;

type Guard<T extends ServerActionType> = (s: AppState, a: ActionOf<T>, actor: Actor) => void;

const forbidden = () => new Refusal(403, 'forbidden', 'Akun ini tidak bisa melakukan tindakan tersebut');

const asPlayer = (actor: Actor, playerId: string) => {
  if (actor.role !== 'player' || actor.playerId !== playerId) throw forbidden();
};
const asBrand = (actor: Actor, brandId: string) => {
  if (actor.role !== 'brand' || actor.brandId !== brandId) throw forbidden();
};
const asAdmin = (actor: Actor) => {
  if (actor.role !== 'admin') throw forbidden();
};

const questIn = (s: AppState, id: string) => s.quests.find((q) => q.id === id)!;

/** The participation, if the caller is the player doing it. */
function myWork(s: AppState, pid: string, actor: Actor): Participation {
  const p = s.participations.find((x) => x.id === pid)!;
  if (actor.role !== 'player' || actor.playerId !== p.playerId) throw notFound('Pengerjaan', pid);
  return p;
}
/** The participation, if it's on one of the calling brand's quests. */
function workForMe(s: AppState, pid: string, actor: Actor): Participation {
  const p = s.participations.find((x) => x.id === pid)!;
  if (actor.role !== 'brand' || actor.brandId !== questIn(s, p.questId).brandId) throw notFound('Pengerjaan', pid);
  return p;
}
function myQuest(s: AppState, id: string, actor: Actor): Quest {
  const q = questIn(s, id);
  if (actor.role !== 'brand' || actor.brandId !== q.brandId) throw notFound('Quest', id);
  return q;
}

const wrongStatus = (status: string) => refuse('wrong_status', `Tidak bisa dilakukan saat statusnya "${status}"`, { status });
/** Work can be changed and (re)sent while in progress, or after a rejection that isn't final. */
const mustBeEditable = (p: Participation) => {
  if (p.status !== 'berjalan' && !(p.status === 'ditolak' && !p.final)) throw wrongStatus(p.status);
};

/** Why this quest can't be published (the checks of BuatQuest's five steps). */
function publishProblems(s: AppState, q: Quest): void {
  const brand = s.brands[q.brandId];
  if (brand.kyb.status !== 'lolos' || brand.blocked) throw refuse('kyb_required', 'Brand wajib lolos verifikasi usaha sebelum memasang quest');

  const missing = [
    q.title.trim().length < 5 && 'title',
    (q.goal ?? '').trim().length < 5 && 'goal',
    q.description.trim().length < 10 && 'description',
    q.objectives.length === 0 && 'objectives',
    q.requirements.length === 0 && 'requirements',
    !Object.values(q.proof).some(Boolean) && 'proof',
    (q.proofExample ?? '').trim().length < 5 && 'proofExample',
    !q.online && !q.location.trim() && 'location',
    !q.online && !q.radius && 'radius',
    new Date(q.endDate) < new Date(q.startDate) && 'endDate',
  ].filter(Boolean);
  if (missing.length) throw refuse('incomplete', 'Data quest belum lengkap', { fields: missing });

  const minReward = brand.badBrand ? RULES.badBrandMinReward : RULES.minReward;
  if (q.reward < minReward) throw refuse('reward_too_low', `Reward minimal ${rupiah(minReward)} per player`, { minReward });

  const violations = moderate([q.title, q.goal, q.description, ...q.objectives, ...q.requirements].join(' '));
  if (violations.length) throw refuse('moderation', `Konten melanggar pedoman: ${violations.join(', ')}`, { violations });

  const { activeCount, balance } = selectBrandFinance(s, q.brandId);
  const quota = brandQuota(brand);
  if (activeCount >= quota) throw refuse('quota_full', `Kuota quest aktif penuh (${activeCount}/${quota})`, { activeCount, quota });

  const total = q.slots * q.reward;
  const needed = total + Math.round(total * RULES.feeRate);
  if (balance < needed) throw refuse('insufficient_balance', `Saldo kurang ${rupiah(needed - balance)}`, { balance, needed });
}

const isLive = (q: Quest) => q.status === 'aktif' || q.status === 'ditinjau_admin';

export const GUARD: { [T in Exclude<ServerActionType, 'AUTO_APPROVE_DUE'>]: Guard<T> } = {
  /* ---------------- Player: account ---------------- */
  REGISTER_PLAYER: () => {},
  SET_PROFILE: (_s, a, actor) => asPlayer(actor, a.playerId),
  SET_KYC: (s, a, actor) => {
    asPlayer(actor, a.playerId);
    if (s.players[a.playerId].kyc.status === 'lolos') throw refuse('already_verified', 'Identitas sudah terverifikasi');
    if (a.kyc.status === 'lolos' && (!a.kyc.dob || usia(a.kyc.dob) < RULES.minAge))
      throw refuse('too_young', `Usia minimal ${RULES.minAge} tahun`);
  },
  TOGGLE_PUSH: (_s, a, actor) => asPlayer(actor, a.playerId),
  SET_TITLE_BADGE: (s, a, actor) => {
    asPlayer(actor, a.playerId);
    if (!s.players[a.playerId].badges.includes(a.badge))
      throw refuse('badge_locked', `Terkunci: ${BADGES.find((b) => b.id === a.badge)?.desc ?? 'badge belum dimiliki'}`);
  },

  /* ---------------- Player: quests ---------------- */
  TAKE_QUEST: (s, a, actor) => {
    asPlayer(actor, a.playerId);
    const q = questIn(s, a.questId);
    if (s.brands[q.brandId].blocked) throw refuse('cannot_take', 'Quest tidak aktif', { reason: 'closed' });
    const check = selectQuestHelpers(s).canTake(q);
    if (!check.ok) throw refuse('cannot_take', check.label, { reason: check.reason });
  },
  TOGGLE_OBJECTIVE: (s, a, actor) => {
    const p = myWork(s, a.pid, actor);
    mustBeEditable(p);
    if (a.index >= p.progress.length) throw notFound('Langkah', String(a.index));
  },
  SUBMIT_PROOF: (s, a, actor) => {
    const p = myWork(s, a.pid, actor);
    mustBeEditable(p);
    if (!p.progress.every(Boolean)) throw refuse('objectives_open', 'Selesaikan semua langkah dulu');
    const need = questIn(s, p.questId).proof;
    const missing = [
      need.photo && !a.proof.photos.length && 'photo',
      need.video && !a.proof.video && 'video',
      need.gps && !a.proof.gps?.ok && 'gps',
      need.text && a.proof.text.trim().length < 5 && 'text',
      need.link && a.proof.link.trim().length < 5 && 'link',
    ].filter(Boolean);
    if (missing.length) throw refuse('proof_incomplete', 'Bukti belum lengkap', { missing });
  },
  CANCEL_PARTICIPATION: (s, a, actor) => {
    const p = myWork(s, a.pid, actor);
    if (p.status !== 'berjalan') throw wrongStatus(p.status);
  },
  OPEN_DISPUTE: (s, a, actor) => {
    const p = myWork(s, a.pid, actor);
    if (p.status !== 'ditolak' || p.final) throw wrongStatus(p.status);
  },
  RATE_BRAND: (s, a, actor) => {
    const p = myWork(s, a.pid, actor);
    if (p.status !== 'selesai') throw wrongStatus(p.status);
    if (p.brandRating) throw refuse('already_rated', 'Brand sudah dinilai untuk quest ini');
  },
  REPORT_QUEST: (_s, a, actor) => asPlayer(actor, a.playerId),
  WITHDRAW: (s, a, actor) => {
    asPlayer(actor, a.playerId);
    const pl = s.players[a.playerId];
    if (pl.blocked) throw refuse('blocked', 'Akun diblokir');
    if (pl.kyc.status !== 'lolos') throw refuse('kyc_required', 'Verifikasi identitas dulu');
    if (!pl.wallets?.some((w) => `${w.label} ${w.sub}` === a.bank)) throw refuse('unknown_wallet', 'Rekening tujuan tidak terdaftar di akunmu');
    const { balance, withdrawnToday } = selectPlayerFinance(s, a.playerId);
    const remaining = Math.max(0, RULES.dailyWithdrawLimit - withdrawnToday);
    if (a.amount < RULES.minWithdraw) throw refuse('below_minimum', `Minimal penarikan ${rupiah(RULES.minWithdraw)}`);
    if (a.amount > balance) throw refuse('insufficient_balance', 'Jumlah melebihi saldo', { balance });
    if (a.amount > remaining) throw refuse('daily_limit', `Melebihi sisa batas harian (${rupiah(remaining)})`, { remaining });
  },
  SET_TARGET: (_s, a, actor) => asPlayer(actor, a.playerId),

  /* ---------------- Brand ---------------- */
  REGISTER_BRAND: () => {},
  UPDATE_BRAND: (s, a, actor) => {
    asBrand(actor, a.brandId);
    const { status } = s.brands[a.brandId].kyb;
    if (a.data.kyb?.status && status !== 'ditolak' && status !== 'belum') throw wrongStatus(status);
    // Counts towards the quest quota, so it has to be true
    const { website, address } = { ...s.brands[a.brandId], ...a.data };
    if (a.data.kyb?.profileComplete && !(website?.trim() && address?.trim())) throw refuse('incomplete', 'Lengkapi website dan alamat dulu', { fields: ['website', 'address'] });
  },
  SAVE_QUEST: (s, a, actor) => {
    asBrand(actor, a.quest.brandId);
    // Published quests are locked: their escrow is already funded
    const existing = s.quests.find((q) => q.id === a.quest.id);
    if (existing && existing.status !== 'draf') throw wrongStatus(existing.status);
    if (a.quest.status !== 'draf') publishProblems(s, a.quest);
  },
  CLOSE_QUEST: (s, a, actor) => {
    // Closing refunds unused escrow, so it must not happen twice
    const q = myQuest(s, a.questId, actor);
    if (!isLive(q)) throw wrongStatus(q.status);
  },
  DELETE_QUEST: (s, a, actor) => {
    const q = myQuest(s, a.questId, actor);
    if (isLive(q)) throw wrongStatus(q.status);
    if (s.participations.length || s.reports.length || s.invites.length) throw refuse('has_history', 'Quest yang pernah berjalan tidak bisa dihapus');
  },
  APPROVE_WORK: (s, a, actor) => {
    const p = workForMe(s, a.pid, actor);
    if (p.status !== 'ditinjau') throw wrongStatus(p.status);
  },
  REJECT_WORK: (s, a, actor) => {
    const p = workForMe(s, a.pid, actor);
    if (p.status !== 'ditinjau') throw wrongStatus(p.status);
  },
  TOPUP: (_s, a, actor) => {
    asBrand(actor, a.brandId);
    if (a.amount < MIN_TOPUP) throw refuse('below_minimum', `Minimal top up ${rupiah(MIN_TOPUP)}`);
  },
  SET_PACKAGE: (s, a, actor) => {
    asBrand(actor, a.brandId);
    if (packageById(s.brands[a.brandId].package).id === a.package) throw refuse('same_package', 'Paket ini sudah aktif');
    const { price } = packageById(a.package);
    const { balance } = selectBrandFinance(s, a.brandId);
    if (balance < price) throw refuse('insufficient_balance', `Saldo kurang ${rupiah(price - balance)}`, { balance, needed: price });
  },
  INVITE_PLAYER: (s, a, actor) => {
    const q = myQuest(s, a.questId, actor);
    if (!packageById(s.brands[q.brandId].package).invite) throw refuse('package_required', 'Undangan player butuh Paket Bisnis');
    if (q.status !== 'aktif') throw wrongStatus(q.status);
    const pl = s.players[a.playerId];
    if (pl.blocked || pl.kyc.status !== 'lolos') throw refuse('player_unavailable', 'Player ini belum bisa diundang');
    if (s.invites.length) throw refuse('already_invited', 'Player sudah diundang ke quest ini');
    if (s.participations.some((p) => p.playerId === a.playerId)) throw refuse('already_taken', 'Player sudah mengambil quest ini');
  },

  /* ---------------- Admin ---------------- */
  KYB_DECISION: (s, a, actor) => {
    asAdmin(actor);
    const { status } = s.brands[a.brandId].kyb;
    if (status !== 'diproses') throw wrongStatus(status);
  },
  KYC_DECISION: (s, a, actor) => {
    asAdmin(actor);
    const { status } = s.players[a.playerId].kyc;
    if (status !== 'diproses') throw wrongStatus(status);
  },
  QUEST_DECISION: (s, a, actor) => {
    asAdmin(actor);
    const { status } = questIn(s, a.questId);
    if (status !== 'ditinjau_admin') throw wrongStatus(status);
  },
  TAKEDOWN_QUEST: (s, a, actor) => {
    asAdmin(actor);
    const q = questIn(s, a.questId);
    if (!isLive(q)) throw wrongStatus(q.status);
  },
  DISMISS_REPORTS: (s, _a, actor) => {
    asAdmin(actor);
    if (!s.reports.some((r) => r.status === 'terbuka')) throw refuse('no_open_reports', 'Tidak ada laporan terbuka');
  },
  RESOLVE_DISPUTE: (s, _a, actor) => {
    asAdmin(actor);
    const [d] = s.disputes;
    if (d.status !== 'terbuka') throw wrongStatus(d.status);
  },
  FRAUD_ACTION: (s, _a, actor) => {
    asAdmin(actor);
    const [f] = s.fraudFlags;
    if (f.status !== 'terbuka') throw wrongStatus(f.status);
  },
  APPEAL_DECISION: (s, _a, actor) => {
    asAdmin(actor);
    const [f] = s.fraudFlags;
    if (f.appeal?.status !== 'menunggu') throw refuse('no_appeal', 'Tidak ada banding yang menunggu');
  },

  /* ---------------- Notifications ---------------- */
  READ_NOTIFS: (_s, a, actor) => {
    if (a.role !== actor.role || a.to !== inboxOf(actor)) throw forbidden();
  },
  READ_NOTIF: (s, a, actor) => {
    const [n] = s.notifs;
    if (n.role !== actor.role || n.to !== inboxOf(actor)) throw notFound('Notifikasi', a.id);
  },
};

/** The `to` of notifications addressed to this caller. */
export const inboxOf = (actor: Actor) => (actor.role === 'player' ? actor.playerId : actor.role === 'brand' ? actor.brandId : 'admin');
