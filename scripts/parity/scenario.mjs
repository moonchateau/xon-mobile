/**
 * Action sequence for the parity check. Follows the mockup README's demo flow,
 * then exercises every remaining action and the edge cases in the rules:
 * streak bonus, level-up, BAD BRAND at reputation 0, first-quest admin review,
 * escrow refunds, disputes both ways, and the 48-hour auto-approve.
 * `{ advanceHours }` moves the frozen clock forward.
 */

const proofOf = (extra = {}) => ({
  photos: [{ name: 'foto-1.jpg', ts: '2026-12-13T03:40:00.000Z', gps: '-6.1944, 106.8890' }],
  video: null,
  text: '',
  link: 'instagram.com/p/abc',
  gps: { ok: true, distM: 38 },
  ts: '2026-12-13T03:41:00.000Z',
  ...extra,
});
const CLEAN = { gps: 'lolos', waktu: 'lolos', duplikat: 'lolos' };
const AI = { score: 92, notes: ['Foto unik (tidak ada duplikat)', 'Bukti lengkap: foto, GPS, tautan', 'Sesuai contoh bukti'] };

/** What BuatQuest.jsx `save()` builds from the "Ulasan Google Maps" template. */
const newQuest = (id, brandId, status, o = {}) => ({
  baseFilled: 0,
  createdAt: '2026-12-13T03:30:00.000Z',
  mapPos: { x: 50, y: 40 },
  distanceKm: 2.4,
  funded: false,
  category: 'ulasan',
  title: 'Tulis Ulasan Jujur di Google Maps',
  goal: 'Menambah ulasan asli di Google Maps toko',
  description: 'Kunjungi toko kami, coba produknya, lalu tulis ulasan jujur di Google Maps disertai foto.',
  objectives: ['Kunjungi toko & beli produk', 'Foto produk di lokasi', 'Tulis ulasan min. 30 kata di Google Maps', 'Kirim tautan ulasan'],
  requirements: ['Punya akun Google aktif'],
  proof: { photo: true, video: false, gps: true, text: false, link: true },
  proofExample: 'Foto produk di dalam toko + tautan ulasan Google Maps yang sudah tayang.',
  reward: 30000,
  difficulty: 'mudah',
  durationMin: 30,
  online: false,
  slots: 20,
  template: 't-ulasan',
  location: 'Kopi Senja Pulogadung',
  radius: 150,
  minLevel: 'bronze',
  startDate: '2026-12-13T02:00:00.000Z',
  endDate: '2026-12-27T02:00:00.000Z',
  xp: 5,
  id,
  brandId,
  status,
  ...o,
});

export const SCENARIO = [
  /* --- README demo flow --- */
  { type: 'ONBOARDED' },
  { type: 'LOGIN', role: 'brand', brandId: 'b1' },
  { type: 'SAVE_QUEST', quest: newQuest('qa1', 'b1', 'aktif') },
  { type: 'SWITCH_ROLE', role: 'player' },
  { type: 'TAKE_QUEST', questId: 'qa1', playerId: 'w1', pid: 'pa1' },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 0 },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 1 },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 1 },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 1 },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 2 },
  { type: 'TOGGLE_OBJECTIVE', pid: 'pa1', index: 3 },
  { type: 'SUBMIT_PROOF', pid: 'pa1', proof: proofOf(), checks: CLEAN, ai: AI },
  { type: 'SWITCH_ROLE', role: 'brand' },
  // w1 has streak 4 days / 29 perfect → this 5★ unlocks the +2 XP bonus
  { type: 'APPROVE_WORK', pid: 'pa1', rating: 5, comment: 'Mantap!' },
  { type: 'SWITCH_ROLE', role: 'player' },
  { type: 'RATE_BRAND', pid: 'pa1', rating: 5, comment: 'Brief jelas.' },

  /* --- Reject → dispute → admin decides for the player --- */
  { type: 'TAKE_QUEST', questId: 'q17', playerId: 'w1', pid: 'pa2' },
  { type: 'SUBMIT_PROOF', pid: 'pa2', proof: proofOf(), checks: CLEAN, ai: AI },
  { type: 'REJECT_WORK', pid: 'pa2', reason: 'Foto buram / tidak jelas' },
  { type: 'SUBMIT_PROOF', pid: 'pa2', proof: proofOf({ text: 'ulang' }), checks: CLEAN, ai: AI },
  { type: 'REJECT_WORK', pid: 'pa2', reason: 'Lokasi di luar radius' },
  { type: 'OPEN_DISPUTE', pid: 'pa2', reason: 'Saya benar-benar di lokasi.', id: 'da1' },
  { type: 'RESOLVE_DISPUTE', disputeId: 'da1', winner: 'player', note: 'Struk valid.' },
  // Seeded open dispute, decided for the brand
  { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'brand', note: 'GPS 4,1 km dari gerai.' },

  /* --- Ratings: a non-perfect rating resets the streak; reputation 0 → BAD BRAND --- */
  { type: 'TAKE_QUEST', questId: 'q7', playerId: 'w1', pid: 'pa3' },
  { type: 'SUBMIT_PROOF', pid: 'pa3', proof: proofOf(), checks: CLEAN, ai: AI },
  { type: 'APPROVE_WORK', pid: 'pa3', rating: 3, comment: '' },
  { type: 'RATE_BRAND', pid: 'pa3', rating: 1, comment: 'Lambat' },
  { type: 'RATE_BRAND', pid: 'pa3', rating: 3, comment: '' },
  // Glow Nusantara (b4) near zero: a 2★ rating (−4) drops it to 0 → BAD BRAND
  { type: 'UPDATE_BRAND', brandId: 'b4', data: { reputation: 3 } },
  { type: 'RATE_BRAND', pid: 'pa3', rating: 2, comment: 'Produk telat' },
  { type: 'TAKE_QUEST', questId: 'q18', playerId: 'w5', pid: 'pa4' },
  { type: 'SUBMIT_PROOF', pid: 'pa4', proof: proofOf(), checks: CLEAN, ai: AI },
  { type: 'APPROVE_WORK', pid: 'pa4', rating: 1, comment: 'Tidak sesuai' },
  { type: 'RATE_BRAND', pid: 'pa4', rating: 2, comment: '' },

  /* --- Level-up: Budi at 2.495 XP crosses Silver on approval (no rating) --- */
  { type: 'SET_PROFILE', playerId: 'w3', data: { xp: 2495 } },
  { type: 'APPROVE_WORK', pid: 'p7', rating: null, comment: '' },

  /* --- Player account --- */
  { type: 'TOGGLE_PUSH', playerId: 'w1', key: 'promo' },
  { type: 'TOGGLE_PUSH', playerId: 'w1', key: 'quest' },
  { type: 'SET_TITLE_BADGE', playerId: 'w1', badge: 'streak-3' },
  { type: 'SET_PROFILE', playerId: 'w1', data: { city: 'Depok', interests: ['konten', 'event'], bio: 'Halo' } },
  { type: 'WITHDRAW', playerId: 'w1', amount: 120000, bank: 'BCA •••• 4521' },
  { type: 'SET_TARGET', playerId: 'w1', target: { name: 'Motor', emoji: '🛵', amount: 15000000, deadline: '2027-06-01T02:00:00.000Z', createdAt: '2026-12-13T03:30:00.000Z' } },
  { type: 'REPORT_QUEST', questId: 'q18', playerId: 'w1', reason: 'Penipuan atas nama brand', note: 'Minta transfer.' },
  { type: 'CANCEL_PARTICIPATION', pid: 'p1' },

  /* --- New player: register, KYC under 18 rejected, then a passing KYC --- */
  { type: 'REGISTER_PLAYER', id: 'wnew1', name: 'Rani Kusuma', phone: '081299990000' },
  { type: 'SET_PROFILE', playerId: 'wnew1', data: { city: 'Bekasi', interests: ['survei'] } },
  { type: 'SET_KYC', playerId: 'wnew1', kyc: { status: 'ditolak', name: 'Rani Kusuma', dob: '2010-02-01', note: 'Usia 16 tahun. Usia minimal 18 tahun.' } },
  {
    type: 'SET_KYC',
    playerId: 'wnew1',
    kyc: { status: 'lolos', name: 'Rani K.', nik: '3175••••••••0007', dob: '2000-05-14', liveness: 97, bank: { type: 'ewallet', label: 'DANA', number: '•••• 7788', name: 'Rani K.' }, verifiedAt: '2026-12-13T03:35:00.000Z' },
  },
  { type: 'REGISTER_PLAYER', id: 'wnew2', name: '', phone: '081211112222' },

  /* --- New brand: register (KYB) → admin approves; first quest → admin review --- */
  {
    type: 'REGISTER_BRAND',
    brand: {
      id: 'bnew1',
      name: 'Roti Bakar Mas Joko',
      industry: 'UMKM · Makanan',
      city: 'Depok',
      email: 'joko@rotibakar.id',
      phone: '0812 1111 2222',
      color: '#7C3AED',
      bio: '',
      kyb: {
        status: 'diproses',
        docs: { nib: true, npwp: true, akta: true },
        pic: { name: 'Joko Susilo', kyc: true },
        agency: false,
        letterOfAuthority: false,
        ownership: { method: 'instagram', value: '@rotibakarmasjoko', verified: true },
        profileComplete: false,
        submittedAt: '2026-12-13T03:30:00.000Z',
      },
      twoFA: true,
    },
  },
  { type: 'KYB_DECISION', brandId: 'bnew1', approve: false, note: 'NIB tidak terbaca.' },
  { type: 'UPDATE_BRAND', brandId: 'bnew1', data: { kyb: { status: 'diproses', note: '', submittedAt: '2026-12-13T04:00:00.000Z' } } },
  { type: 'UPDATE_BRAND', brandId: 'bnew1', data: { website: 'rotibakar.id', address: 'Jl. Margonda 1', kyb: { profileComplete: true } } },
  { type: 'KYB_DECISION', brandId: 'bnew1', approve: true, note: 'Lengkap.' },
  { type: 'SAVE_QUEST', quest: newQuest('qa2', 'bnew1', 'draf', { reward: 40000, slots: 5 }) },
  { type: 'SAVE_QUEST', quest: newQuest('qa2', 'bnew1', 'aktif', { reward: 40000, slots: 5 }) },
  { type: 'QUEST_DECISION', questId: 'qa2', approve: false, note: 'Tagar menyesatkan' },
  { type: 'SAVE_QUEST', quest: newQuest('qa3', 'bnew1', 'aktif', { reward: 45000, slots: 4 }) },
  { type: 'QUEST_DECISION', questId: 'qa3', approve: true, note: '' },
  { type: 'QUEST_DECISION', questId: 'q15', approve: true },
  { type: 'KYB_DECISION', brandId: 'b8', approve: false, note: 'Meniru merek Kopi Senja', block: true },
  { type: 'KYB_DECISION', brandId: 'b7', approve: true },

  /* --- Brand money & packages, invites --- */
  { type: 'TOPUP', brandId: 'b1', amount: 2500000, method: 'Virtual Account BCA' },
  { type: 'SET_PACKAGE', brandId: 'b1', package: 'pro' },
  { type: 'SET_PACKAGE', brandId: 'b1', package: 'starter' },
  { type: 'SET_PACKAGE', brandId: 'b1', package: 'bisnis' },
  { type: 'INVITE_PLAYER', questId: 'q2', playerId: 'w4' },
  { type: 'TAKE_QUEST', questId: 'q2', playerId: 'w4', pid: 'pa5' },
  { type: 'INVITE_PLAYER', questId: 'q3', playerId: 'w1' },
  { type: 'CLOSE_QUEST', questId: 'q1' },
  { type: 'CLOSE_QUEST', questId: 'q13' },
  { type: 'DELETE_QUEST', questId: 'q13' },

  /* --- Moderation & fraud --- */
  { type: 'REPORT_QUEST', questId: 'q16', playerId: 'w1', reason: 'Meminta bayar di muka', note: '' },
  { type: 'TAKEDOWN_QUEST', questId: 'q16', note: 'Meminta bayar di muka' },
  { type: 'DISMISS_REPORTS', questId: 'q18', note: 'Tidak terbukti' },
  { type: 'KYC_DECISION', playerId: 'w13', approve: false, note: 'Di bawah 18 tahun' },
  { type: 'KYC_DECISION', playerId: 'w11', approve: true },
  { type: 'FRAUD_ACTION', flagId: 'f1', action: 'blokir', note: 'Mock location' },
  { type: 'FRAUD_ACTION', flagId: 'f3', action: 'aman' },
  { type: 'APPEAL_DECISION', flagId: 'f5', accept: true, note: 'Bukti video meyakinkan' },
  { type: 'FRAUD_ACTION', flagId: 'f2', action: 'blokir' },

  /* --- Time passes: 48 h auto-approve (p2, p6 have clean checks; p7 already paid) --- */
  { type: 'AUTO_APPROVE_DUE' },
  { advanceHours: 12 },
  { type: 'AUTO_APPROVE_DUE' },
  { advanceHours: 40 },
  { type: 'AUTO_APPROVE_DUE' },
  { advanceHours: 30 },
  { type: 'AUTO_APPROVE_DUE' },

  /* --- Notifications --- */
  { type: 'READ_NOTIF', id: 'n5' },
  { type: 'READ_NOTIFS', role: 'player', to: 'w1' },
  { type: 'READ_NOTIFS', role: 'brand', to: 'b1' },

  /* --- Demo controls --- */
  { type: 'LOGIN', role: 'player', playerId: 'wnew1' },
  { type: 'USE_DEMO_ACCOUNTS' },
  { type: 'LOGOUT' },
  { type: 'SWITCH_ROLE', role: 'admin' },
  { type: 'RESTART' },
  { type: 'UNKNOWN_ACTION' },
  { type: 'LOGIN', role: 'brand' },
  { type: 'RESET' },
];
