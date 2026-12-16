/**
 * Port of the reducer in d:\id-jobstreet\src\store\AppStore.jsx — same cases,
 * same order, same rules. Pure: (state, action) → state. scripts/parity runs
 * this and the original side by side and compares the results.
 */
import {
  ADMIN_NAME,
  DEMO_BRAND,
  DEMO_PLAYER,
  RULES,
  levelOf,
  packageById,
  seedAdminLog,
  seedBrandTx,
  seedBrands,
  seedDailies,
  seedDisputes,
  seedFraudFlags,
  seedInvites,
  seedNotifs,
  seedParticipations,
  seedPlayers,
  seedQuests,
  seedReports,
  seedTargets,
  seedWithdrawals,
} from './mock';
import type {
  AdminLogEntry,
  AppState,
  Brand,
  Dispute,
  Notif,
  NotifIcon,
  Participation,
  Player,
  Quest,
  Role,
} from './types';
import { CHANGES } from './changes';
import { rupiah, uid } from './format';
import type { Action } from './actions';

export const seed = (): AppState => ({
  auth: { loggedIn: false, role: null, onboarded: false, playerId: DEMO_PLAYER, brandId: DEMO_BRAND },
  players: seedPlayers(),
  brands: seedBrands(),
  quests: seedQuests(),
  participations: seedParticipations(),
  disputes: seedDisputes(),
  fraudFlags: seedFraudFlags(),
  reports: seedReports(),
  invites: seedInvites(),
  withdrawals: seedWithdrawals(),
  targets: seedTargets(),
  dailies: seedDailies(),
  brandTx: seedBrandTx(),
  notifs: seedNotifs(),
  adminLog: seedAdminLog(),
});

const now = () => new Date().toISOString();
const notif = (role: Role, to: string, icon: NotifIcon, title: string, body: string, link?: string): Notif => ({
  id: uid('n'),
  role,
  to,
  icon,
  title,
  body,
  link,
  date: now(),
  read: false,
});
const log = (action: string, target: string, note = ''): AdminLogEntry => ({ id: uid('al'), action, target, note, date: now(), by: ADMIN_NAME });
const clamp = (n: number, a: number, b: number) => Math.max(a, Math.min(b, n));

/* ---------- Pure helpers on state ---------- */

const findQ = (s: AppState, id: string) => s.quests.find((q) => q.id === id) as Quest;
const findP = (s: AppState, id: string) => s.participations.find((p) => p.id === id) as Participation;
const setP = (s: AppState, id: string, fn: (p: Participation) => Participation): AppState => ({
  ...s,
  participations: s.participations.map((p) => (p.id === id ? fn(p) : p)),
});
const setPlayer = (s: AppState, id: string, fn: (p: Player) => Player): AppState => ({ ...s, players: { ...s.players, [id]: fn(s.players[id]) } });
const setBrand = (s: AppState, id: string, fn: (b: Brand) => Brand): AppState => ({ ...s, brands: { ...s.brands, [id]: fn(s.brands[id]) } });
const addNotifs = (s: AppState, ...ns: Notif[]): AppState => ({ ...s, notifs: [...ns, ...s.notifs] });
const addLog = (s: AppState, entry: AdminLogEntry): AppState => ({ ...s, adminLog: [entry, ...s.adminLog] });
const markDaily = (s: AppState, id: string, playerId: string): AppState =>
  playerId === s.auth.playerId ? { ...s, dailies: s.dailies.map((d) => (d.id === id ? { ...d, done: true } : d)) } : s;

type ApproveOpts = { rating?: number | null; comment?: string; mode?: 'brand' | 'auto' | 'admin' };

/** Approve proof: pay the reward from escrow, give XP (+streak bonus), raise reputation. */
function approve(s: AppState, pid: string, { rating = null, comment = '', mode = 'brand' }: ApproveOpts = {}): AppState {
  const p = findP(s, pid);
  if (!p || p.status === 'selesai') return s;
  const q = findQ(s, p.questId);
  const pl = s.players[p.playerId];
  const brand = s.brands[q.brandId];

  // Streak: a perfect rating adds to the count; anything less resets it.
  let streak = pl.streak || { days: 0, total: 0, perfect: true, bonus: false };
  let bonus = 0;
  if (rating === 5) {
    streak = { ...streak, total: streak.total + 1 };
    if (streak.days >= RULES.streakDays && streak.total >= RULES.streakQuests) {
      streak.bonus = true;
      bonus = RULES.streakBonusXp;
    }
  } else if (rating !== null) {
    streak = { days: 0, total: 0, perfect: true, bonus: false };
  }
  const xpEarned = q.xp + bonus;
  const before = levelOf(pl.xp);
  const after = levelOf(pl.xp + xpEarned);

  let n = setP(s, pid, (x) => ({
    ...x,
    status: 'selesai',
    paidAt: now(),
    xpEarned,
    review: rating ? { rating, comment, date: now() } : null,
    autoApproved: mode === 'auto',
    adminApproved: mode === 'admin',
  }));
  n = setPlayer(n, p.playerId, (x) => ({
    ...x,
    xp: x.xp + xpEarned,
    reputation: clamp((x.reputation ?? 90) + (rating && rating <= 2 ? -2 : 1), 0, 100),
    streak,
  }));
  const how =
    mode === 'auto' ? 'Lolos otomatis (48 jam tanpa review, cek bersih)' : mode === 'admin' ? 'Disetujui admin melalui sengketa' : `Disetujui ${brand.name}`;
  const ns = [notif('player', p.playerId, 'money', 'Reward diterima 🎉', `${rupiah(q.reward)} + ${xpEarned} XP · ${how}`, `/p/kerja/${pid}`)];
  if (bonus) ns.push(notif('player', p.playerId, 'streak', 'Bonus streak aktif! 🔥', `+${bonus} XP tambahan untuk setiap quest sempurna mulai sekarang.`, '/p/level'));
  if (after.id !== before.id) ns.push(notif('player', p.playerId, 'level', `Naik ke level ${after.name}! ${after.emoji}`, `Quest baru terbuka: ${after.perk}.`, '/p/level'));
  if (mode !== 'brand')
    ns.push(
      notif(
        'brand',
        q.brandId,
        'money',
        mode === 'auto' ? 'Bukti lolos otomatis' : 'Sengketa diputuskan: player menang',
        `${pl.name} · ${q.title} · ${rupiah(q.reward)} dibayarkan dari escrow`,
        `/b/tinjau/${pid}`,
      ),
    );
  return addNotifs(n, ...ns);
}

function refundUnused(s: AppState, questId: string, label: string): AppState {
  const q = findQ(s, questId);
  if (!q.funded) return s;
  const lost = (p: Participation) => CHANGES.refundFailedWork && p.status === 'ditolak' && !!p.final;
  const used = s.participations.filter((p) => p.questId === questId && ['selesai', 'berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status) && !lost(p)).length;
  const refund = Math.max(0, q.slots - used) * q.reward;
  if (!refund) return s;
  return { ...s, brandTx: [{ id: uid('bt'), brandId: q.brandId, type: 'refund', label: `${label}: ${q.title}`, amount: refund, date: now() }, ...s.brandTx] };
}

/**
 * Give back the reward of work that just failed for good, if its quest already
 * closed. On a live quest nothing happens: the slot frees up, or closing refunds it.
 */
function refundFailed(s: AppState, questId: string): AppState {
  const q = findQ(s, questId);
  if (!CHANGES.refundFailedWork || !q.funded || ['aktif', 'ditinjau_admin'].includes(q.status)) return s;
  return { ...s, brandTx: [{ id: uid('bt'), brandId: q.brandId, type: 'refund', label: `Pengembalian escrow (tugas tidak selesai): ${q.title}`, amount: q.reward, date: now() }, ...s.brandTx] };
}

export function reducer(state: AppState, a: Action): AppState {
  const s = state;
  switch (a.type) {
    case 'HYDRATE':
      return a.state;

    /* ---------------- Auth ---------------- */
    case 'ONBOARDED':
      return { ...s, auth: { ...s.auth, onboarded: true } };
    case 'LOGIN':
      return {
        ...s,
        auth: { ...s.auth, loggedIn: true, onboarded: true, role: a.role, playerId: a.playerId || s.auth.playerId, brandId: a.brandId || s.auth.brandId },
      };
    case 'SWITCH_ROLE':
      return { ...s, auth: { ...s.auth, loggedIn: true, role: a.role } };
    case 'USE_DEMO_ACCOUNTS':
      return { ...s, auth: { ...s.auth, playerId: DEMO_PLAYER, brandId: DEMO_BRAND } };
    case 'LOGOUT':
      return { ...s, auth: { ...s.auth, loggedIn: false, role: null } };
    case 'RESTART':
      return { ...s, auth: { ...seed().auth } };
    case 'RESET':
      return { ...seed(), auth: { ...s.auth, playerId: DEMO_PLAYER, brandId: DEMO_BRAND } };

    /* ---------------- Player: account ---------------- */
    case 'REGISTER_PLAYER': {
      const pl: Player = {
        id: a.id,
        name: a.name || 'Player Baru',
        phone: a.phone,
        city: '',
        interests: [],
        color: '#2EE6C5',
        xp: 0,
        reputation: 100,
        rating: 0,
        badges: [],
        streak: { days: 0, total: 0, perfect: true, bonus: false },
        referral: { code: (a.name || 'XON').split(' ')[0].toUpperCase() + '-' + a.id.slice(-3).toUpperCase(), invited: 0, qualified: 0, xpEarned: 0 },
        kyc: { status: 'belum' },
        wallets: [],
        push: { quest: true, review: true, wallet: true, promo: false },
        bio: '',
        joined: now(),
        device: 'Android · ID baru',
        isNew: true,
      };
      return { ...s, players: { ...s.players, [a.id]: pl }, auth: { ...s.auth, loggedIn: true, onboarded: true, role: 'player', playerId: a.id } };
    }
    case 'SET_PROFILE':
      return setPlayer(s, a.playerId, (x) => ({ ...x, ...a.data }));
    case 'SET_KYC': {
      let n = setPlayer(s, a.playerId, (x) => ({
        ...x,
        name: a.kyc.name || x.name,
        kyc: { ...x.kyc, ...a.kyc },
        wallets: a.kyc.bank
          ? [{ id: 'kyc-bank', label: a.kyc.bank.label, sub: a.kyc.bank.number, name: a.kyc.bank.name, em: a.kyc.bank.type === 'ewallet' ? '💳' : '🏦' }]
          : x.wallets,
      }));
      if (a.kyc.status === 'lolos')
        n = addNotifs(n, notif('player', a.playerId, 'shield', 'Verifikasi identitas berhasil ✅', 'Kamu sekarang bisa mengambil quest dan menarik reward.', '/p/jelajah'));
      return n;
    }
    case 'TOGGLE_PUSH':
      return setPlayer(s, a.playerId, (x) => ({ ...x, push: { ...x.push!, [a.key]: !x.push?.[a.key] } }));
    case 'SET_TITLE_BADGE':
      return setPlayer(s, a.playerId, (x) => ({ ...x, titleBadge: a.badge }));

    /* ---------------- Player: quests ---------------- */
    case 'TAKE_QUEST': {
      const q = findQ(s, a.questId);
      const pl = s.players[a.playerId];
      const p: Participation = {
        id: a.pid || uid('p'),
        questId: a.questId,
        playerId: a.playerId,
        status: 'berjalan',
        progress: q.objectives.map(() => false),
        takenAt: now(),
        lockedUntil: q.endDate,
        proof: null,
        checks: null,
        ai: null,
        rejectReason: '',
        attempts: 0,
        review: null,
        brandRating: null,
        paidAt: null,
        xpEarned: 0,
        autoApproveAt: null,
      };
      let n: AppState = {
        ...s,
        participations: [...s.participations, p],
        invites: s.invites.map((i) => (i.questId === q.id && i.playerId === a.playerId ? { ...i, status: 'diterima' } : i)),
      };
      n = addNotifs(n, notif('brand', q.brandId, 'user', `${pl.name} mengambil quest`, `${q.title} · slot terkunci sampai deadline`, `/b/quest/${q.id}`));
      return markDaily(n, 'd-take', a.playerId);
    }
    case 'TOGGLE_OBJECTIVE':
      return setP(s, a.pid, (p) => ({ ...p, progress: p.progress.map((v, i) => (i === a.index ? !v : v)) }));
    case 'SUBMIT_PROOF': {
      const p = findP(s, a.pid);
      const q = findQ(s, p.questId);
      const pl = s.players[p.playerId];
      const submittedAt = now();
      let n = setP(s, a.pid, (x) => ({
        ...x,
        status: 'ditinjau',
        proof: a.proof,
        checks: a.checks,
        ai: a.ai,
        submittedAt,
        autoApproveAt: new Date(Date.now() + RULES.autoApproveHours * 3600000).toISOString(),
        attempts: x.attempts + (x.status === 'ditolak' ? 1 : 0),
        rejectReason: '',
      }));
      n = addNotifs(n, notif('brand', q.brandId, 'review', `${pl.name} mengirim bukti`, q.title, `/b/tinjau/${p.id}`));
      return markDaily(n, 'd-submit', p.playerId);
    }
    case 'CANCEL_PARTICIPATION': {
      const p = findP(s, a.pid);
      let n: AppState = { ...s, participations: s.participations.filter((x) => x.id !== a.pid) };
      n = setPlayer(n, p.playerId, (x) => ({
        ...x,
        xp: Math.max(0, x.xp - RULES.cancelXpPenalty),
        reputation: clamp((x.reputation ?? 90) - RULES.cancelRepPenalty, 0, 100),
      }));
      return refundFailed(n, p.questId);
    }
    case 'OPEN_DISPUTE': {
      const p = findP(s, a.pid);
      const q = findQ(s, p.questId);
      const pl = s.players[p.playerId];
      const d: Dispute = {
        id: a.id || uid('d'),
        pid: a.pid,
        openedBy: 'player',
        reason: a.reason,
        status: 'terbuka',
        createdAt: now(),
        slaDue: new Date(Date.now() + RULES.disputeSlaHours * 3600000).toISOString(),
      };
      let n: AppState = { ...s, disputes: [d, ...s.disputes] };
      n = setP(n, a.pid, (x) => ({ ...x, status: 'sengketa', disputeId: d.id }));
      return addNotifs(
        n,
        notif('admin', 'admin', 'dispute', 'Sengketa baru (SLA 24 jam)', `${pl.name} vs ${s.brands[q.brandId].name} · ${q.title}`, `/a/sengketa/${d.id}`),
        notif('brand', q.brandId, 'dispute', 'Sengketa dibuka', `${pl.name} mengajukan sengketa atas penolakan bukti. Admin memutuskan ≤24 jam.`, `/b/tinjau/${p.id}`),
      );
    }
    case 'RATE_BRAND': {
      const p = findP(s, a.pid);
      const q = findQ(s, p.questId);
      let n = setP(s, a.pid, (x) => ({ ...x, brandRating: { rating: a.rating, comment: a.comment, date: now() } }));
      n = setBrand(n, q.brandId, (b) => {
        const reputation = clamp((b.reputation ?? 80) + (a.rating >= 4 ? 1 : a.rating <= 2 ? -4 : 0), 0, 100);
        return { ...b, reputation, badBrand: reputation === 0 };
      });
      n = addNotifs(n, notif('brand', q.brandId, 'star', `Rating baru: ${a.rating} bintang`, `Dari ${s.players[p.playerId].name} · ${q.title}`, `/b/profil`));
      return markDaily(n, 'd-rate', p.playerId);
    }
    case 'REPORT_QUEST': {
      const q = findQ(s, a.questId);
      const n: AppState = {
        ...s,
        reports: [{ id: uid('r'), questId: a.questId, by: a.playerId, reason: a.reason, note: a.note, status: 'terbuka', date: now() }, ...s.reports],
      };
      return addNotifs(n, notif('admin', 'admin', 'report', 'Laporan quest baru', `"${q.title}" — ${a.reason}`, `/a/quest/${q.id}`));
    }
    case 'WITHDRAW':
      return { ...s, withdrawals: [{ id: uid('wd'), playerId: a.playerId, amount: a.amount, bank: a.bank, date: now(), status: 'berhasil' }, ...s.withdrawals] };
    case 'SET_TARGET':
      return { ...s, targets: { ...s.targets, [a.playerId]: a.target } };

    /* ---------------- Brand ---------------- */
    case 'REGISTER_BRAND': {
      const b = { reputation: 100, rating: 0, package: 'starter', firstQuestApproved: false, totalQuests: 0, color: '#2EE6C5', ...a.brand } as Brand;
      const n: AppState = { ...s, brands: { ...s.brands, [b.id]: b }, auth: { ...s.auth, loggedIn: true, onboarded: true, role: 'brand', brandId: b.id } };
      return addNotifs(n, notif('admin', 'admin', 'shield', 'Pengajuan KYB baru', `${b.name} · ${b.industry}`, `/a/kyb/${b.id}`));
    }
    case 'UPDATE_BRAND': {
      const before = s.brands[a.brandId];
      const n = setBrand(s, a.brandId, (b) => ({ ...b, ...a.data, kyb: { ...b.kyb, ...(a.data.kyb || {}) } }));
      // Resubmitted KYB → back into the admin queue
      if (a.data.kyb?.status === 'diproses' && before.kyb?.status !== 'diproses')
        return addNotifs(n, notif('admin', 'admin', 'shield', 'Pengajuan ulang KYB', `${before.name} memperbaiki data verifikasi usaha`, `/a/kyb/${a.brandId}`));
      return n;
    }
    case 'SAVE_QUEST': {
      const brand = s.brands[a.quest.brandId];
      const quest = { ...a.quest };
      // A brand's first quest is reviewed by admin before it goes live
      if (quest.status === 'aktif' && !brand.firstQuestApproved) quest.status = 'ditinjau_admin';
      const exists = s.quests.some((q) => q.id === quest.id);
      const needsFunding = ['aktif', 'ditinjau_admin'].includes(quest.status) && !quest.funded;
      let n: AppState = { ...s };
      if (needsFunding) {
        const total = quest.slots * quest.reward;
        quest.funded = true;
        n.brandTx = [
          { id: uid('bt'), brandId: quest.brandId, type: 'fee', label: `Biaya layanan 5%: ${quest.title}`, amount: -Math.round(total * RULES.feeRate), date: now() },
          { id: uid('bt'), brandId: quest.brandId, type: 'escrow', label: `Escrow: ${quest.title}`, amount: -total, date: now() },
          ...s.brandTx,
        ];
      }
      n.quests = exists ? s.quests.map((q) => (q.id === quest.id ? quest : q)) : [quest, ...s.quests];
      if (quest.status === 'ditinjau_admin')
        n = addNotifs(n, notif('admin', 'admin', 'quest', 'Quest pertama menunggu tinjauan', `${brand.name} · ${quest.title}`, `/a/quest/${quest.id}`));
      return n;
    }
    case 'CLOSE_QUEST': {
      const n = refundUnused(s, a.questId, 'Pengembalian sisa escrow');
      return { ...n, quests: n.quests.map((q) => (q.id === a.questId ? { ...q, status: 'selesai' } : q)) };
    }
    case 'DELETE_QUEST':
      return { ...s, quests: s.quests.filter((q) => q.id !== a.questId) };
    case 'APPROVE_WORK':
      return approve(s, a.pid, { rating: a.rating, comment: a.comment, mode: 'brand' });
    case 'REJECT_WORK': {
      const p = findP(s, a.pid);
      const q = findQ(s, p.questId);
      let n = setP(s, a.pid, (x) => ({ ...x, status: 'ditolak', rejectReason: a.reason }));
      n = setPlayer(n, p.playerId, (x) => ({ ...x, reputation: clamp((x.reputation ?? 90) - RULES.rejectRepPenalty, 0, 100) }));
      return addNotifs(n, notif('player', p.playerId, 'reject', 'Bukti ditolak', `${q.title}: "${a.reason}". Kirim ulang atau ajukan sengketa.`, `/p/kerja/${p.id}`));
    }
    case 'TOPUP':
      return { ...s, brandTx: [{ id: uid('bt'), brandId: a.brandId, type: 'topup', label: `Top up via ${a.method}`, amount: a.amount, date: now() }, ...s.brandTx] };
    case 'SET_PACKAGE': {
      const pkg = packageById(a.package);
      let n = setBrand(s, a.brandId, (b) => ({ ...b, package: pkg.id }));
      if (pkg.price)
        n = { ...n, brandTx: [{ id: uid('bt'), brandId: a.brandId, type: 'paket', label: `Paket ${pkg.name} (1 bulan)`, amount: -pkg.price, date: now() }, ...n.brandTx] };
      return n;
    }
    case 'INVITE_PLAYER': {
      const q = findQ(s, a.questId);
      const b = s.brands[q.brandId];
      const n: AppState = {
        ...s,
        invites: [{ id: uid('i'), questId: a.questId, playerId: a.playerId, brandId: q.brandId, status: 'terkirim', date: now() }, ...s.invites],
      };
      return addNotifs(n, notif('player', a.playerId, 'invite', `Undangan quest dari ${b.name} ✉️`, `Kamu diundang khusus ke "${q.title}"`, `/p/quest/${q.id}`));
    }

    /* ---------------- Admin ---------------- */
    case 'KYB_DECISION': {
      const b = s.brands[a.brandId];
      let n = setBrand(s, a.brandId, (x) => ({
        ...x,
        kyb: { ...x.kyb, status: a.approve ? 'lolos' : 'ditolak', note: a.note, verifiedAt: a.approve ? now() : null },
        blocked: a.block || x.blocked,
      }));
      n = addLog(n, log(a.approve ? 'KYB disetujui' : a.block ? 'KYB ditolak & akun tiruan diblokir' : 'KYB ditolak', b.name, a.note));
      return addNotifs(
        n,
        notif(
          'brand',
          a.brandId,
          'shield',
          a.approve ? 'Brand Terverifikasi ✅' : 'Verifikasi usaha ditolak',
          a.approve ? 'Badge Brand Terverifikasi aktif. Kamu sekarang bisa memasang quest.' : `Alasan: ${a.note || '-'}`,
          '/b/kyb',
        ),
      );
    }
    case 'KYC_DECISION': {
      const pl = s.players[a.playerId];
      let n = setPlayer(s, a.playerId, (x) => ({ ...x, kyc: { ...x.kyc, status: a.approve ? 'lolos' : 'ditolak', note: a.note } }));
      n = addLog(n, log(a.approve ? 'KYC disetujui (manual)' : 'KYC ditolak', pl.name, a.note));
      return addNotifs(n, notif('player', a.playerId, 'shield', a.approve ? 'Verifikasi identitas berhasil ✅' : 'Verifikasi identitas ditolak', a.note || '', '/p/profil'));
    }
    case 'QUEST_DECISION': {
      const q = findQ(s, a.questId);
      let n: AppState = { ...s, quests: s.quests.map((x) => (x.id === a.questId ? { ...x, status: a.approve ? 'aktif' : 'ditolak', adminNote: a.note } : x)) };
      if (a.approve) n = setBrand(n, q.brandId, (b) => ({ ...b, firstQuestApproved: true }));
      else n = refundUnused(n, a.questId, 'Pengembalian escrow (quest ditolak)');
      n = addLog(n, log(a.approve ? 'Quest disetujui tayang' : 'Quest ditolak', q.title, a.note));
      return addNotifs(
        n,
        notif(
          'brand',
          q.brandId,
          'quest',
          a.approve ? 'Quest kamu sudah tayang 🚀' : 'Quest ditolak admin',
          a.approve ? q.title : `${q.title} — ${a.note}. Dana escrow dikembalikan.`,
          `/b/quest/${q.id}`,
        ),
      );
    }
    case 'TAKEDOWN_QUEST': {
      const q = findQ(s, a.questId);
      let n: AppState = { ...s, quests: s.quests.map((x) => (x.id === a.questId ? { ...x, status: 'takedown', adminNote: a.note } : x)) };
      n = { ...n, reports: n.reports.map((r) => (r.questId === a.questId ? { ...r, status: 'ditindak' } : r)) };
      n = refundUnused(n, a.questId, 'Pengembalian escrow (takedown)');
      n = addLog(n, log('Quest di-takedown', q.title, a.note));
      const reporters = [...new Set(s.reports.filter((r) => r.questId === a.questId).map((r) => r.by))];
      return addNotifs(
        n,
        notif('brand', q.brandId, 'warning', 'Quest diturunkan admin', `${q.title} — ${a.note}`, `/b/quest/${q.id}`),
        ...reporters.map((pid) => notif('player', pid, 'shield', 'Laporanmu ditindaklanjuti', `Quest "${q.title}" sudah diturunkan. Terima kasih!`, '/p/beranda')),
      );
    }
    case 'DISMISS_REPORTS': {
      const q = findQ(s, a.questId);
      const n: AppState = { ...s, reports: s.reports.map((r) => (r.questId === a.questId ? { ...r, status: 'ditolak' } : r)) };
      return addLog(n, log('Laporan quest ditolak', q.title, a.note));
    }
    case 'RESOLVE_DISPUTE': {
      const d = s.disputes.find((x) => x.id === a.disputeId) as Dispute;
      const p = findP(s, d.pid);
      const q = findQ(s, p.questId);
      const pl = s.players[p.playerId];
      let n: AppState = {
        ...s,
        disputes: s.disputes.map((x) => (x.id === d.id ? { ...x, status: 'selesai', winner: a.winner, note: a.note, decidedAt: now() } : x)),
      };
      if (a.winner === 'player') n = approve(n, d.pid, { mode: 'admin' });
      else {
        n = setP(n, d.pid, (x) => ({ ...x, status: 'ditolak', final: true, rejectReason: `${x.rejectReason} (keputusan final admin)` }));
        n = refundFailed(n, q.id);
        n = addNotifs(
          n,
          notif('player', p.playerId, 'dispute', 'Sengketa diputuskan', `Penolakan brand dipertahankan: ${a.note}`, `/p/kerja/${p.id}`),
          notif('brand', q.brandId, 'dispute', 'Sengketa diputuskan: brand menang', `${pl.name} · ${q.title}`, `/b/tinjau/${p.id}`),
        );
      }
      return addLog(n, log('Sengketa diputuskan', `${q.title} · ${pl.name}`, `${a.winner === 'player' ? 'Player' : 'Brand'} menang — ${a.note}`));
    }
    case 'FRAUD_ACTION': {
      const f = s.fraudFlags.find((x) => x.id === a.flagId)!;
      const pl = s.players[f.playerId];
      let n: AppState = { ...s, fraudFlags: s.fraudFlags.map((x) => (x.id === a.flagId ? { ...x, status: a.action === 'blokir' ? 'diblokir' : 'aman' } : x)) };
      n = setPlayer(n, f.playerId, (x) => ({ ...x, blocked: a.action === 'blokir', flagged: a.action === 'blokir' }));
      return addLog(n, log(a.action === 'blokir' ? 'Akun diblokir' : 'Flag ditandai aman', pl.name, `${f.type} — ${a.note || ''}`));
    }
    case 'APPEAL_DECISION': {
      const f = s.fraudFlags.find((x) => x.id === a.flagId)!;
      const pl = s.players[f.playerId];
      let n: AppState = {
        ...s,
        fraudFlags: s.fraudFlags.map((x) =>
          x.id === a.flagId ? { ...x, status: a.accept ? 'aman' : 'diblokir', appeal: { ...x.appeal!, status: a.accept ? 'diterima' : 'ditolak' } } : x,
        ),
      };
      if (a.accept) n = setPlayer(n, f.playerId, (x) => ({ ...x, blocked: false, flagged: false }));
      return addLog(n, log(a.accept ? 'Banding diterima, blokir dicabut' : 'Banding ditolak', pl.name, a.note));
    }

    /* ---------------- System ---------------- */
    case 'AUTO_APPROVE_DUE': {
      const due = s.participations.filter(
        (p) => p.status === 'ditinjau' && p.autoApproveAt && new Date(p.autoApproveAt) <= new Date() && p.checks && !Object.values(p.checks).includes('gagal'),
      );
      return due.reduce((acc, p) => approve(acc, p.id, { mode: 'auto' }), s);
    }
    case 'READ_NOTIFS':
      return { ...s, notifs: s.notifs.map((n) => (n.role === a.role && n.to === a.to ? { ...n, read: true } : n)) };
    case 'READ_NOTIF':
      return { ...s, notifs: s.notifs.map((n) => (n.id === a.id ? { ...n, read: true } : n)) };
    default:
      return s;
  }
}
