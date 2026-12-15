/**
 * Port of d:\id-jobstreet\src\data\mock.js — rules, constants and seed data.
 * Kept in the same order as the original so the two can be diffed; changes are
 * only types, plus PACKAGES colours as theme token names instead of CSS vars.
 */
import { hariIni, jam } from '@/utils/format'
import type {
  AdminLogEntry, BankAccount, Brand, BrandTx, Daily, Difficulty, Dispute, FraudFlag, Invite, KategoriId, Kyb, Kyc,
  LevelId, Notif, PackageId, Participation, Player, Proof, Quest, Report, SavingTarget, Withdrawal,
} from './types'

/* =========================================================
   KONFIGURASI & ATURAN (lihat brief "XON - Dev information")
   ========================================================= */

/** Akun demo bawaan */
export const DEMO_PLAYER = 'w1'
export const DEMO_BRAND = 'b1'
export const ADMIN_NAME = 'Admin Rina'

export const RULES = {
  minWithdraw: 50000, // brief: Minimum tarik [Rp__] — asumsi
  dailyWithdrawLimit: 5000000, // batas tarik harian
  autoApproveHours: 48, // tidak direview dalam 48 jam → otomatis lolos jika cek bersih
  dailyQuestLimit: 5, // batas quest per hari (anti-fraud)
  disputeSlaHours: 24, // SLA tiket sengketa
  feeRate: 0.05, // biaya layanan XON — asumsi
  minReward: 25000, // reward minimal per player
  badBrandMinReward: 50000, // reward minimal naik untuk BAD BRAND
  streakDays: 3,
  streakQuests: 30,
  streakBonusXp: 2,
  cancelXpPenalty: 5,
  cancelRepPenalty: 5,
  rejectRepPenalty: 3,
  minAge: 18,
}

/** Tingkatan level. Brief: "Ambang XP: 10000" → Platinum di 10.000 XP (ambang antara = asumsi) */
export const LEVELS: { id: LevelId; name: string; min: number; emoji: string; perk: string }[] = [
  { id: 'bronze', name: 'Bronze', min: 0, emoji: '🥉', perk: 'Akses quest dasar' },
  { id: 'silver', name: 'Silver', min: 2500, emoji: '🥈', perk: 'Quest reward menengah & survei lapangan' },
  { id: 'gold', name: 'Gold', min: 5000, emoji: '🥇', perk: 'Quest premium & kampanye brand' },
  { id: 'platinum', name: 'Platinum', min: 10000, emoji: '💎', perk: 'Quest eksklusif & undangan langsung brand' },
]
export const levelIdx = (id: LevelId) => LEVELS.findIndex((l) => l.id === id)
export const levelOf = (xp = 0) => [...LEVELS].reverse().find((l) => xp >= l.min)!
export const nextLevelOf = (xp = 0) => LEVELS.find((l) => l.min > xp) || null

export const XP_BY_DIFFICULTY: Record<Difficulty, number> = { mudah: 5, sedang: 7, sulit: 10 }
export const DIFFICULTY_LABEL: Record<Difficulty, string> = { mudah: 'Mudah', sedang: 'Sedang', sulit: 'Sulit' }

export const KATEGORI: { id: KategoriId; label: string; emoji: string; color: string }[] = [
  { id: 'konten', label: 'Konten Kreator', emoji: '🎬', color: '#FF6B6B' },
  { id: 'ulasan', label: 'Ulasan Produk', emoji: '⭐', color: '#FF8FAB' },
  { id: 'survei', label: 'Survei Lapangan', emoji: '📋', color: '#2EE6C5' },
  { id: 'event', label: 'Event & Promosi', emoji: '🎪', color: '#FF9F43' },
  { id: 'mystery', label: 'Mystery Shopper', emoji: '🕵️', color: '#A78BFA' },
  { id: 'desain', label: 'Desain', emoji: '🎨', color: '#5AA9FF' },
  { id: 'data', label: 'Entri Data', emoji: '💻', color: '#3DDC97' },
]
export const kategoriById = (id: string) => KATEGORI.find((k) => k.id === id) || KATEGORI[0]

export const CITIES = ['Jakarta Selatan', 'Jakarta Timur', 'Jakarta Pusat', 'Jakarta Barat', 'Jakarta Utara', 'Depok', 'Tangerang', 'Bekasi', 'Bogor', 'Bandung', 'Surabaya', 'Yogyakarta']

export const PROOF_TYPES = [
  { id: 'photo', label: 'Foto dari kamera', emoji: '📷' },
  { id: 'video', label: 'Video dari kamera', emoji: '🎥' },
  { id: 'gps', label: 'Lokasi GPS', emoji: '📍' },
  { id: 'text', label: 'Teks', emoji: '📝' },
  { id: 'link', label: 'Tautan', emoji: '🔗' },
]

export const BADGES = [
  { id: 'photo-master', name: 'Photo Master', emoji: '📸', desc: '10 quest foto lolos' },
  { id: 'content-expert', name: 'Content Expert', emoji: '🎬', desc: '15 quest konten lolos' },
  { id: 'surveyor', name: 'Surveyor Andal', emoji: '📋', desc: '10 survei lapangan lolos' },
  { id: 'agen-rahasia', name: 'Agen Rahasia', emoji: '🕵️', desc: '5 mystery shopper lolos' },
  { id: 'jagoan-jakarta', name: 'Jagoan Jakarta', emoji: '🏙️', desc: '20 quest di Jakarta' },
  { id: 'streak-3', name: 'Streak 3 Hari', emoji: '🔥', desc: 'Selesaikan quest 3 hari beruntun' },
  { id: 'sempurna-10', name: 'Sempurna ×10', emoji: '💯', desc: '10 rating bintang 5 beruntun' },
  { id: 'pionir', name: 'Pionir XON', emoji: '🚀', desc: 'Bergabung di tahun pertama' },
]
export const badgeById = (id: string) => BADGES.find((b) => b.id === id)

/** Paket brand: filter pemain, kuota quest, durasi posting quest. `color` is a theme token name (mockup: var(--silver) etc.). */
export const PACKAGES: { id: PackageId; name: string; price: number; activeQuota: number; durationDays: number; filters: string[]; invite: boolean; color: 'silver' | 'teal' | 'primary' }[] = [
  { id: 'starter', name: 'Starter', price: 0, activeQuota: 3, durationDays: 14, filters: ['Kota'], invite: false, color: 'silver' },
  { id: 'pro', name: 'Pro', price: 499000, activeQuota: 15, durationDays: 30, filters: ['Kota', 'Level minimum', 'Rating minimum'], invite: false, color: 'teal' },
  { id: 'bisnis', name: 'Bisnis', price: 1499000, activeQuota: 50, durationDays: 60, filters: ['Kota', 'Level minimum', 'Rating minimum', 'Badge & minat'], invite: true, color: 'primary' },
]
export const packageById = (id?: string) => PACKAGES.find((p) => p.id === id) || PACKAGES[0]

/** Kelengkapan KYB → batas quest aktif ("semakin lengkap semakin banyak quest") */
export const KYB_TIERS = [
  { min: 1, label: 'Dokumen usaha', limit: 3 },
  { min: 2, label: '+ Kepemilikan merek', limit: 15 },
  { min: 3, label: '+ Profil lengkap', limit: Infinity },
]
export const kybScore = (b?: Brand) => {
  const k: Partial<Kyb> = b?.kyb || {}
  let s = 0
  if (k.docs?.nib && k.docs?.npwp && k.docs?.akta && k.pic?.kyc) s++
  if (k.ownership?.verified) s++
  if (k.profileComplete) s++
  return s
}
export const brandQuota = (b?: Brand) => {
  const tier = [...KYB_TIERS].reverse().find((t) => kybScore(b) >= t.min)
  return Math.min(packageById(b?.package).activeQuota, tier ? tier.limit : 0)
}

/** Moderasi otomatis: kata terlarang */
export const BANNED = [
  { words: ['judi', 'slot gacor', 'togel', 'casino', 'taruhan'], label: 'Judi' },
  { words: ['pinjol', 'pinjaman online', 'pinjaman cepat'], label: 'Pinjol ilegal' },
  { words: ['mlm', 'member get member', 'downline', 'skema piramida'], label: 'MLM' },
  { words: ['dewasa', '18+', 'open bo', 'konten vulgar'], label: 'Konten dewasa' },
  { words: ['bayar di muka', 'transfer dulu', 'deposit', 'biaya pendaftaran', 'aktivasi akun', 'uang jaminan'], label: 'Meminta bayar di muka' },
]
export const moderate = (text = ''): string[] => {
  const t = text.toLowerCase()
  return BANNED.filter((g) => g.words.some((w) => t.includes(w))).map((g) => g.label)
}

export const REJECT_REASONS = ['Foto buram / tidak jelas', 'Lokasi di luar radius', 'Tag/tagar tidak sesuai', 'Bukti tidak lengkap', 'Konten tidak sesuai brief']
export const REPORT_REASONS = ['Meminta bayar di muka', 'Penipuan atas nama brand', 'Judi / pinjol / MLM', 'Konten dewasa', 'Lokasi tidak aman', 'Lainnya']
export const BANKS = ['BCA', 'Mandiri', 'BRI', 'BNI', 'GoPay', 'OVO', 'DANA']

/** Template quest UMKM — buat quest dalam 3 langkah */
export type QuestTemplate = Pick<Quest, 'category' | 'title' | 'goal' | 'description' | 'objectives' | 'requirements' | 'proof' | 'proofExample' | 'reward' | 'difficulty' | 'durationMin' | 'online' | 'slots'> & { id: string; emoji: string; name: string }

export const TEMPLATES: QuestTemplate[] = [
  {
    id: 't-ulasan',
    emoji: '⭐',
    name: 'Ulasan Google Maps',
    category: 'ulasan',
    title: 'Tulis Ulasan Jujur di Google Maps',
    goal: 'Menambah ulasan asli di Google Maps toko',
    description: 'Kunjungi toko kami, coba produknya, lalu tulis ulasan jujur di Google Maps disertai foto.',
    objectives: ['Kunjungi toko & beli produk', 'Foto produk di lokasi', 'Tulis ulasan min. 30 kata di Google Maps', 'Kirim tautan ulasan'],
    requirements: ['Punya akun Google aktif', 'Belum pernah mengulas toko ini'],
    proof: { photo: true, video: false, gps: true, text: false, link: true },
    proofExample: 'Foto produk di dalam toko + tautan ulasan Google Maps yang sudah tayang.',
    reward: 30000,
    difficulty: 'mudah',
    durationMin: 30,
    online: false,
    slots: 20,
  },
  {
    id: 't-foto',
    emoji: '📸',
    name: 'Foto Produk / Menu',
    category: 'konten',
    title: 'Foto Estetik Produk Kami',
    goal: 'Mengumpulkan foto produk untuk media sosial',
    description: 'Datang ke toko, ambil 5 foto produk yang estetik dengan cahaya alami.',
    objectives: ['Datang ke toko', 'Ambil 5 foto produk', 'Kirim foto resolusi asli'],
    requirements: ['HP dengan kamera yang bagus'],
    proof: { photo: true, video: false, gps: true, text: false, link: false },
    proofExample: '5 foto produk, tajam dan terang, diambil di lokasi toko.',
    reward: 75000,
    difficulty: 'sedang',
    durationMin: 45,
    online: false,
    slots: 5,
  },
  {
    id: 't-kunjungan',
    emoji: '🛍️',
    name: 'Kunjungan Toko',
    category: 'mystery',
    title: 'Kunjungi Toko & Nilai Pelayanan',
    goal: 'Menilai pelayanan dan kebersihan toko',
    description: 'Berbelanja seperti pelanggan biasa lalu isi penilaian singkat.',
    objectives: ['Belanja min. Rp20.000 (diganti)', 'Foto struk & etalase', 'Isi penilaian pelayanan'],
    requirements: ['Teliti dan jujur'],
    proof: { photo: true, video: false, gps: true, text: true, link: false },
    proofExample: 'Foto struk dan etalase + penilaian tertulis min. 3 kalimat.',
    reward: 50000,
    difficulty: 'mudah',
    durationMin: 30,
    online: false,
    slots: 10,
  },
  {
    id: 't-sosmed',
    emoji: '📣',
    name: 'Bagikan di Media Sosial',
    category: 'konten',
    title: 'Bagikan Promo Kami di Instagram Story',
    goal: 'Menjangkau lebih banyak calon pembeli',
    description: 'Unggah materi promo kami ke Instagram Story dan tandai akun kami.',
    objectives: ['Unduh materi promo', 'Unggah ke Instagram Story', 'Tandai akun toko', 'Kirim tangkapan layar'],
    requirements: ['Akun Instagram publik min. 300 pengikut'],
    proof: { photo: true, video: false, gps: false, text: false, link: true },
    proofExample: 'Tangkapan layar Story yang menampilkan tag akun toko.',
    reward: 25000,
    difficulty: 'mudah',
    durationMin: 10,
    online: true,
    slots: 30,
  },
]

/* =========================================================
   PLAYER
   ========================================================= */

const kycOk = (name: string, dob: string, bank?: BankAccount): Kyc => ({
  status: 'lolos',
  nik: '3175••••••••' + String(Math.floor(1000 + Math.random() * 8999)),
  dob,
  liveness: 98,
  bank,
  verifiedAt: hariIni(-200),
})

export const seedPlayers = (): Record<string, Player> => ({
  w1: {
    id: 'w1',
    name: 'Dimas Pratama',
    phone: '0812-3456-7890',
    city: 'Jakarta Timur',
    interests: ['konten', 'ulasan', 'survei'],
    color: '#7C5CFF',
    xp: 2860,
    reputation: 94,
    rating: 4.9,
    badges: ['photo-master', 'jagoan-jakarta', 'streak-3', 'pionir'],
    titleBadge: 'photo-master',
    streak: { days: 4, total: 29, perfect: true, bonus: false },
    referral: { code: 'DIMAS-XON', invited: 3, qualified: 2, xpEarned: 20 },
    kyc: kycOk('Dimas Pratama', '2000-05-14', { type: 'bank', label: 'BCA', number: '•••• 4521', name: 'Dimas Pratama' }),
    wallets: [
      { id: 'bca', label: 'BCA', sub: '•••• 4521', name: 'Dimas Pratama', em: '🏦' },
      { id: 'gopay', label: 'GoPay', sub: '0812-••••-7890', name: 'Dimas Pratama', em: '💚' },
    ],
    push: { quest: true, review: true, wallet: true, promo: false },
    bio: 'Kreator konten & pemburu quest. Suka eksplor kuliner dan gaya hidup lokal.',
    joined: hariIni(-210),
    device: 'Android · ID 8f2a…c41',
  },
  w2: { id: 'w2', name: 'Sari Wulandari', city: 'Depok', color: '#EC4899', xp: 5420, reputation: 97, rating: 4.8, badges: ['content-expert', 'sempurna-10'], titleBadge: 'content-expert', interests: ['konten'], kyc: kycOk('Sari', '1998-02-01'), device: 'iOS · ID 22bd…e10' },
  w3: { id: 'w3', name: 'Budi Santoso', city: 'Jakarta Selatan', color: '#0EA5E9', xp: 1180, reputation: 81, rating: 4.4, badges: [], interests: ['konten'], kyc: kycOk('Budi', '1999-07-12'), device: 'Android · ID 71ac…093' },
  w4: { id: 'w4', name: 'Putri Ayu', city: 'Tangerang', color: '#F97316', xp: 10650, reputation: 99, rating: 4.9, badges: ['photo-master', 'content-expert', 'sempurna-10'], titleBadge: 'photo-master', interests: ['konten', 'event'], kyc: kycOk('Putri', '1997-11-30'), device: 'iOS · ID 9e31…5aa' },
  w5: { id: 'w5', name: 'Rizky Hidayat', city: 'Bekasi', color: '#10B981', xp: 2990, reputation: 90, rating: 4.7, badges: ['surveyor'], titleBadge: 'surveyor', interests: ['survei', 'data'], kyc: kycOk('Rizky', '2001-03-09'), device: 'Android · ID 3f8e…b72' },
  w6: { id: 'w6', name: 'Nadia Putri', city: 'Jakarta Pusat', color: '#8B5CF6', xp: 3720, reputation: 86, rating: 4.6, badges: ['surveyor'], interests: ['survei'], kyc: kycOk('Nadia', '2002-08-21'), device: 'Android · ID 55c0…1de' },
  w7: { id: 'w7', name: 'Fajar Nugroho', city: 'Bogor', color: '#EF4444', xp: 2650, reputation: 84, rating: 4.5, badges: [], interests: ['event'], kyc: kycOk('Fajar', '1996-04-18'), device: 'Android · ID a90b…77f' },
  w8: { id: 'w8', name: 'Intan Permata', city: 'Jakarta Barat', color: '#14B8A6', xp: 6880, reputation: 98, rating: 5.0, badges: ['content-expert'], interests: ['desain'], kyc: kycOk('Intan', '1995-12-02'), device: 'iOS · ID c3d4…a19' },
  w9: { id: 'w9', name: 'Andre Wijaya', city: 'Jakarta Utara', color: '#64748B', xp: 640, reputation: 58, rating: 3.9, badges: [], interests: ['konten'], kyc: kycOk('Andre', '2003-01-15'), device: 'Android · ID 0bad…f00', flagged: true },
  w10: { id: 'w10', name: 'Sinta Lestari', city: 'Depok', color: '#DB2777', xp: 420, reputation: 72, rating: 4.2, badges: [], interests: ['ulasan'], kyc: kycOk('Sinta', '2004-06-06'), device: 'Android · ID a1b2…c3d', flagged: true },
  w11: { id: 'w11', name: 'Sinta L.', city: 'Depok', color: '#BE185D', xp: 60, reputation: 70, rating: 0, badges: [], interests: ['ulasan'], kyc: { status: 'diproses', nik: '3276••••••••4410', dob: '2004-06-06', liveness: 61 }, device: 'Android · ID a1b2…c3d', flagged: true },
  w12: { id: 'w12', name: 'Rudi Hartono', city: 'Bekasi', color: '#475569', xp: 1310, reputation: 40, rating: 4.0, badges: [], interests: ['mystery'], kyc: kycOk('Rudi', '1994-10-10'), device: 'Android · ID 7777…eee', blocked: true },
  w13: { id: 'w13', name: 'Yoga Prasetyo', city: 'Jakarta Timur', color: '#0891B2', xp: 0, reputation: 100, rating: 0, badges: [], interests: ['data'], kyc: { status: 'diproses', nik: '3175••••••••2281', dob: '2008-09-01', liveness: 95, note: 'Usia di bawah 18 tahun berdasarkan NIK' }, device: 'Android · ID 4c4c…aa0' },
})

/* =========================================================
   BRAND
   ========================================================= */

const kybOk = (o: Partial<Kyb> = {}): Kyb => ({
  status: 'lolos',
  docs: { nib: true, npwp: true, akta: true },
  pic: { name: 'Penanggung Jawab', kyc: true },
  agency: false,
  ownership: { method: 'domain', value: '', verified: true },
  profileComplete: true,
  verifiedAt: hariIni(-120),
  ...o,
})

export const seedBrands = (): Record<string, Brand> => withTwoFA({
  b1: {
    id: 'b1',
    name: 'Kopi Senja',
    industry: 'F&B · Kedai Kopi',
    city: 'Jakarta Selatan',
    email: 'ops@kopisenja.id',
    color: '#B45309',
    rating: 4.8,
    reputation: 88,
    package: 'bisnis',
    firstQuestApproved: true,
    totalQuests: 24,
    bio: 'Kedai kopi lokal dengan 18 gerai di Jabodetabek. Kami suka berkolaborasi dengan kreator dan player XON.',
    kyb: kybOk({ pic: { name: 'Rangga Aditya', kyc: true }, ownership: { method: 'domain', value: 'kopisenja.id', verified: true } }),
  },
  b2: { id: 'b2', name: 'Batik Lestari', industry: 'Fashion', city: 'Yogyakarta', color: '#7C3AED', rating: 4.9, reputation: 95, package: 'pro', firstQuestApproved: true, totalQuests: 12, bio: 'Batik tulis dan cap modern dari pengrajin Yogyakarta.', kyb: kybOk({ ownership: { method: 'instagram', value: '@batiklestari', verified: true } }) },
  b3: { id: 'b3', name: 'Segar Mart', industry: 'Ritel · Supermarket', city: 'Bandung', color: '#059669', rating: 4.6, reputation: 82, package: 'bisnis', firstQuestApproved: true, totalQuests: 40, bio: 'Supermarket segar dengan 30 cabang di Jawa Barat.', kyb: kybOk() },
  b4: { id: 'b4', name: 'Glow Nusantara', industry: 'Kecantikan', city: 'Surabaya', color: '#DB2777', rating: 4.7, reputation: 79, package: 'pro', firstQuestApproved: true, totalQuests: 8, bio: 'Skincare lokal berbahan alami Indonesia.', kyb: kybOk({ profileComplete: false }) },
  b5: { id: 'b5', name: 'Gadget Kita', industry: 'Teknologi', city: 'Jakarta Barat', color: '#2563EB', rating: 4.5, reputation: 74, package: 'pro', firstQuestApproved: true, totalQuests: 15, bio: 'Toko gawai dan aksesoris online terpercaya.', kyb: kybOk() },
  b6: { id: 'b6', name: 'Untung Cepat Store', industry: 'Ritel Online', city: 'Jakarta Utara', color: '#475569', rating: 1.6, reputation: 0, badBrand: true, package: 'starter', firstQuestApproved: true, totalQuests: 6, bio: 'Toko online serba ada.', kyb: kybOk({ ownership: { method: 'instagram', value: '@untungcepat', verified: false }, profileComplete: false }) },
  b7: {
    id: 'b7',
    name: 'Rasa Nusantara Catering',
    industry: 'F&B · Katering',
    city: 'Jakarta Pusat',
    email: 'halo@rasanusantara.co.id',
    color: '#CA8A04',
    rating: 0,
    reputation: 100,
    package: 'starter',
    firstQuestApproved: false,
    totalQuests: 0,
    bio: 'Katering rumahan untuk kantor dan acara.',
    kyb: { status: 'diproses', docs: { nib: true, npwp: true, akta: true }, pic: { name: 'Hendra Kusuma', kyc: true }, agency: false, ownership: { method: 'instagram', value: '@rasanusantara.catering', verified: true }, profileComplete: false, submittedAt: jam(-20) },
  },
  b8: {
    id: 'b8',
    name: 'Kopi Senja Official Store',
    industry: 'F&B',
    city: 'Jakarta Barat',
    email: 'kopisenja.promo@gmail.com',
    color: '#92400E',
    rating: 0,
    reputation: 100,
    package: 'starter',
    firstQuestApproved: false,
    totalQuests: 0,
    bio: 'Promo resmi Kopi Senja.',
    similarTo: 'b1',
    kyb: { status: 'diproses', docs: { nib: false, npwp: true, akta: false }, pic: { name: 'Doni', kyc: true }, agency: true, letterOfAuthority: false, ownership: { method: 'instagram', value: '@kopisenja.promo', verified: false }, profileComplete: false, submittedAt: jam(-6) },
  },
  b9: { id: 'b9', name: 'Sambal Bu Rini', industry: 'UMKM · Makanan', city: 'Jakarta Timur', color: '#DC2626', rating: 0, reputation: 100, package: 'starter', firstQuestApproved: false, totalQuests: 1, bio: 'Sambal rumahan resep keluarga sejak 2009.', kyb: kybOk({ ownership: { method: 'instagram', value: '@sambalburini', verified: true }, profileComplete: false, verifiedAt: hariIni(-2) }) },
})

/** Brand terverifikasi di data demo sudah mengaktifkan 2FA */
function withTwoFA(brands: Record<string, Brand>) {
  Object.values(brands).forEach((b) => {
    if (b.kyb?.status === 'lolos') b.twoFA = true
  })
  return brands
}

/* =========================================================
   QUEST
   ========================================================= */

type QuestDefaults = 'online' | 'mapPos' | 'radius' | 'distanceKm' | 'baseFilled' | 'status' | 'funded' | 'minLevel' | 'difficulty' | 'durationMin' | 'createdAt' | 'proof'
type QuestSeed = Omit<Quest, QuestDefaults | 'xp'> & Partial<Pick<Quest, QuestDefaults>>

const q = (o: QuestSeed): Quest => ({
  online: false,
  mapPos: null,
  radius: 150,
  distanceKm: null,
  baseFilled: 0,
  status: 'aktif',
  funded: true,
  minLevel: 'bronze',
  difficulty: 'sedang',
  durationMin: 30,
  createdAt: hariIni(-5),
  proof: { photo: true, video: false, gps: true, text: false, link: false },
  ...o,
  xp: XP_BY_DIFFICULTY[o.difficulty || 'sedang'],
})

export const seedQuests = (): Quest[] => [
  q({
    id: 'q1',
    brandId: 'b1',
    title: 'Review Menu Baru: Es Kopi Gula Aren Pandan',
    goal: 'Meningkatkan awareness menu baru di media sosial',
    category: 'konten',
    description: 'Cicipi Es Kopi Gula Aren Pandan di gerai Kopi Senja terdekat, lalu buat video pendek yang jujur dan menarik. Biaya minuman diganti penuh.',
    location: 'Kopi Senja Rawamangun',
    mapPos: { x: 64, y: 38 },
    distanceKm: 2.1,
    radius: 150,
    startDate: hariIni(-3),
    endDate: hariIni(11),
    durationMin: 45,
    slots: 8,
    reward: 150000,
    difficulty: 'sedang',
    requirements: ['Aktif di Instagram atau TikTok (min. 1.000 pengikut)', 'Domisili Jabodetabek', 'Bersedia datang langsung ke gerai'],
    objectives: ['Datang ke gerai Kopi Senja', 'Beli & cicipi Es Kopi Gula Aren Pandan (simpan struk)', 'Unggah video Reels/TikTok min. 30 detik', 'Tag @kopisenja.id dan pakai tagar #SenjaPandan'],
    proof: { photo: true, video: true, gps: true, text: false, link: true },
    proofExample: 'Foto struk + produk di dalam gerai, dan tautan video Reels/TikTok ≥30 detik yang sudah tayang.',
    createdAt: hariIni(-4),
  }),
  q({
    id: 'q2',
    brandId: 'b1',
    title: 'Survei Kepuasan Pelanggan di 5 Gerai',
    goal: 'Memahami kepuasan pelanggan per gerai',
    category: 'survei',
    description: 'Wawancarai minimal 20 pelanggan di gerai yang ditentukan menggunakan formulir digital yang kami sediakan.',
    location: 'Kopi Senja Kemang',
    mapPos: { x: 30, y: 74 },
    distanceKm: 8.4,
    radius: 200,
    startDate: hariIni(-2),
    endDate: hariIni(7),
    durationMin: 180,
    slots: 5,
    reward: 200000,
    difficulty: 'sulit',
    minLevel: 'silver',
    requirements: ['Komunikatif dan ramah', 'Domisili Jakarta Selatan atau sekitarnya'],
    objectives: ['Ikuti briefing online 15 menit', 'Kunjungi gerai yang ditugaskan', 'Wawancarai min. 20 pelanggan', 'Kirim rekap formulir & foto dokumentasi'],
    proof: { photo: true, video: false, gps: true, text: true, link: true },
    proofExample: 'Foto suasana wawancara di gerai (tanpa wajah pelanggan) + tautan rekap formulir.',
    createdAt: hariIni(-3),
  }),
  q({
    id: 'q3',
    brandId: 'b1',
    title: 'Barista Pop-up Akhir Pekan di Mall',
    goal: 'Mengenalkan produk ke pengunjung mall',
    category: 'event',
    description: 'Bantu tim pop-up booth Kopi Senja di Gandaria City: sajikan sampel dan kenalkan produk ke pengunjung.',
    location: 'Gandaria City, Jakarta Selatan',
    mapPos: { x: 20, y: 60 },
    distanceKm: 11.2,
    radius: 100,
    startDate: hariIni(4),
    endDate: hariIni(6),
    durationMin: 480,
    slots: 4,
    reward: 350000,
    difficulty: 'sulit',
    minLevel: 'silver',
    requirements: ['Berpenampilan rapi', 'Bisa hadir Sabtu & Minggu, 10.00–18.00'],
    objectives: ['Absen di booth (GPS)', 'Bagikan sampel ke pengunjung', 'Catat jumlah sampel', 'Unggah foto kegiatan'],
    proof: { photo: true, video: false, gps: true, text: true, link: false },
    proofExample: 'Foto di booth saat absen dan saat kegiatan + catatan jumlah sampel.',
    createdAt: hariIni(-1),
  }),
  q({
    id: 'q4',
    brandId: 'b1',
    title: 'Desain Poster Promo Gajian',
    goal: 'Materi promo gajian untuk sosmed & gerai',
    category: 'desain',
    description: 'Buat 3 variasi poster promo "Gajian Hemat 30%".',
    online: true,
    location: 'Online',
    startDate: hariIni(-30),
    endDate: hariIni(-16),
    durationMin: 240,
    slots: 2,
    reward: 750000,
    difficulty: 'sulit',
    requirements: ['Portofolio desain grafis'],
    objectives: ['Pelajari brand guideline', 'Kirim 3 draf', 'Kirim file final'],
    proof: { photo: false, video: false, gps: false, text: true, link: true },
    proofExample: 'Tautan Google Drive berisi file PNG & sumber.',
    status: 'selesai',
    createdAt: hariIni(-32),
  }),
  q({
    id: 'q5',
    brandId: 'b2',
    title: 'Foto Produk Batik untuk Katalog Online',
    goal: 'Foto katalog koleksi baru',
    category: 'konten',
    description: 'Foto 30 produk batik dengan latar polos dan 10 foto gaya hidup. Produk dikirim ke alamatmu.',
    online: true,
    location: 'Online (produk dikirim)',
    startDate: hariIni(0),
    endDate: hariIni(14),
    durationMin: 300,
    slots: 3,
    baseFilled: 1,
    reward: 450000,
    difficulty: 'sedang',
    requirements: ['Punya kamera/HP dengan kamera bagus', 'Portofolio foto produk'],
    objectives: ['Terima paket produk', 'Foto 30 produk (latar polos)', 'Foto 10 gaya hidup', 'Unggah ke Google Drive'],
    proof: { photo: true, video: false, gps: false, text: false, link: true },
    proofExample: 'Contoh 3 foto terbaik + tautan folder Google Drive.',
  }),
  q({
    id: 'q6',
    brandId: 'b3',
    title: 'Mystery Shopper Cabang Bandung',
    goal: 'Audit pelayanan cabang',
    category: 'mystery',
    description: 'Berbelanja seperti pelanggan biasa dan nilai pelayanan, kebersihan, dan ketersediaan produk.',
    location: 'Segar Mart Dago, Bandung',
    distanceKm: 148,
    startDate: hariIni(-6),
    endDate: hariIni(3),
    durationMin: 40,
    slots: 8,
    baseFilled: 6,
    reward: 125000,
    difficulty: 'mudah',
    requirements: ['Domisili Bandung', 'Teliti dan detail'],
    objectives: ['Belanja min. Rp50.000 (diganti)', 'Isi formulir penilaian', 'Foto rak produk & struk'],
    proof: { photo: true, video: false, gps: true, text: true, link: false },
    proofExample: 'Foto struk & rak produk di dalam toko + penilaian tertulis.',
  }),
  q({
    id: 'q7',
    brandId: 'b4',
    title: 'Uji Coba Serum & Tulis Ulasan Jujur',
    goal: 'Ulasan jujur di marketplace',
    category: 'ulasan',
    description: 'Gunakan serum Glow Nusantara selama 7 hari dan tulis ulasan jujur di marketplace.',
    online: true,
    location: 'Online (produk dikirim)',
    startDate: hariIni(-2),
    endDate: hariIni(20),
    durationMin: 20,
    slots: 20,
    baseFilled: 13,
    reward: 100000,
    difficulty: 'mudah',
    requirements: ['Tidak alergi niacinamide', 'Aktif di media sosial'],
    objectives: ['Terima produk', 'Gunakan 7 hari & dokumentasikan', 'Tulis ulasan di marketplace'],
    proof: { photo: true, video: false, gps: false, text: false, link: true },
    proofExample: 'Foto produk + tautan ulasan marketplace.',
  }),
  q({
    id: 'q8',
    brandId: 'b5',
    title: 'Input Data Katalog 500 Produk',
    goal: 'Melengkapi katalog toko online',
    category: 'data',
    description: 'Masukkan data spesifikasi 500 produk gawai ke spreadsheet sesuai template.',
    online: true,
    location: 'Online',
    startDate: hariIni(1),
    endDate: hariIni(9),
    durationMin: 600,
    slots: 2,
    reward: 600000,
    difficulty: 'sedang',
    minLevel: 'silver',
    requirements: ['Teliti', 'Menguasai Google Sheets'],
    objectives: ['Pelajari template', 'Input 250 produk pertama', 'Input 250 produk berikutnya', 'Cek ulang & kirim'],
    proof: { photo: false, video: false, gps: false, text: true, link: true },
    proofExample: 'Tautan spreadsheet yang sudah terisi.',
  }),
  q({
    id: 'q9',
    brandId: 'b3',
    title: 'Bagikan Brosur di Car Free Day',
    goal: 'Promosi pembukaan cabang baru',
    category: 'event',
    description: 'Bagikan 300 brosur promo pembukaan cabang baru di area CFD Dago.',
    location: 'CFD Dago, Bandung',
    distanceKm: 150,
    startDate: hariIni(5),
    endDate: hariIni(5),
    durationMin: 240,
    slots: 6,
    baseFilled: 2,
    reward: 175000,
    difficulty: 'mudah',
    requirements: ['Domisili Bandung', 'Bisa hadir Minggu 06.00–10.00'],
    objectives: ['Ambil brosur di titik kumpul', 'Bagikan 300 brosur', 'Foto kegiatan'],
    proof: { photo: true, video: false, gps: true, text: false, link: false },
    proofExample: 'Foto saat membagikan brosur di area CFD.',
  }),
  q({
    id: 'q10',
    brandId: 'b2',
    title: 'Desain Motif Batik Modern untuk Gen Z',
    goal: 'Motif untuk koleksi baru',
    category: 'desain',
    description: 'Ciptakan 2 motif batik kontemporer untuk koleksi terbaru kami.',
    online: true,
    location: 'Online',
    startDate: hariIni(0),
    endDate: hariIni(25),
    durationMin: 900,
    slots: 1,
    reward: 1500000,
    difficulty: 'sulit',
    minLevel: 'gold',
    requirements: ['Portofolio ilustrasi/desain pola', 'Paham filosofi batik'],
    objectives: ['Kirim 3 sketsa konsep', 'Kembangkan 2 motif terpilih', 'Kirim file vektor final'],
    proof: { photo: false, video: false, gps: false, text: true, link: true },
    proofExample: 'Tautan file vektor (AI/SVG) + deskripsi filosofi motif.',
  }),
  q({
    id: 'q11',
    brandId: 'b5',
    title: 'Uji Aplikasi Beta & Laporkan Bug',
    goal: 'QA aplikasi',
    category: 'data',
    description: 'Coba aplikasi belanja versi beta dan laporkan minimal 10 bug.',
    online: true,
    location: 'Online',
    startDate: hariIni(-28),
    endDate: hariIni(-20),
    slots: 10,
    baseFilled: 9,
    reward: 400000,
    difficulty: 'sedang',
    requirements: ['Smartphone Android 10+'],
    objectives: ['Pasang aplikasi beta', 'Uji fitur utama', 'Laporkan 10 bug'],
    proof: { photo: false, video: false, gps: false, text: true, link: true },
    status: 'selesai',
  }),
  q({
    id: 'q12',
    brandId: 'b2',
    title: 'Model Foto Busana Batik Pria',
    goal: 'Lookbook koleksi pria',
    category: 'konten',
    description: 'Menjadi model foto untuk lookbook koleksi batik pria.',
    location: 'Studio Kemang, Jakarta',
    startDate: hariIni(-20),
    endDate: hariIni(-12),
    slots: 2,
    baseFilled: 1,
    reward: 900000,
    difficulty: 'sulit',
    requirements: ['Pria, tinggi min. 170 cm'],
    objectives: ['Fitting busana', 'Sesi foto 4 jam'],
    status: 'selesai',
  }),
  q({
    id: 'q13',
    brandId: 'b1',
    title: 'Barista Tamu untuk Workshop Latte Art',
    goal: 'Workshop pelanggan',
    category: 'event',
    description: 'Mencari barista berpengalaman untuk memandu workshop latte art bagi pelanggan.',
    location: 'Kopi Senja Kemang',
    mapPos: { x: 32, y: 70 },
    distanceKm: 8.1,
    startDate: hariIni(14),
    endDate: hariIni(14),
    slots: 2,
    reward: 500000,
    difficulty: 'sulit',
    minLevel: 'gold',
    requirements: ['Pengalaman barista min. 2 tahun'],
    objectives: ['Siapkan materi', 'Pandu workshop 2 jam'],
    status: 'draf',
    funded: false,
  }),
  q({
    id: 'q14',
    brandId: 'b2',
    title: 'Duta Batik Lestari: Kampanye 1 Bulan',
    goal: 'Duta merek untuk kampanye nasional',
    category: 'konten',
    description: 'Jadi wajah kampanye "Batik Setiap Hari" selama satu bulan: 8 konten + 1 sesi live.',
    online: true,
    location: 'Online + 1 sesi di Jakarta',
    startDate: hariIni(2),
    endDate: hariIni(32),
    durationMin: 1200,
    slots: 2,
    reward: 2500000,
    difficulty: 'sulit',
    minLevel: 'platinum',
    requirements: ['Level Platinum', 'Rating min. 4,8'],
    objectives: ['Buat 8 konten', 'Ikut 1 sesi live', 'Laporan performa'],
    proof: { photo: true, video: true, gps: false, text: true, link: true },
    proofExample: 'Tautan 8 konten + ringkasan performa.',
  }),
  q({
    id: 'q15',
    brandId: 'b9',
    title: 'Tulis Ulasan Jujur di Google Maps — Sambal Bu Rini',
    goal: 'Menambah ulasan asli di Google Maps toko',
    category: 'ulasan',
    description: 'Kunjungi warung kami, coba sambalnya, lalu tulis ulasan jujur di Google Maps disertai foto.',
    location: 'Sambal Bu Rini, Cipinang',
    mapPos: { x: 46, y: 26 },
    distanceKm: 3.0,
    startDate: hariIni(0),
    endDate: hariIni(14),
    slots: 20,
    reward: 30000,
    difficulty: 'mudah',
    requirements: ['Punya akun Google aktif'],
    objectives: ['Kunjungi warung & beli produk', 'Foto produk di lokasi', 'Tulis ulasan min. 30 kata', 'Kirim tautan ulasan'],
    proof: { photo: true, video: false, gps: true, text: false, link: true },
    proofExample: 'Foto produk di warung + tautan ulasan Google Maps.',
    status: 'ditinjau_admin',
    template: 't-ulasan',
    createdAt: jam(-5),
  }),
  q({
    id: 'q16',
    brandId: 'b6',
    title: 'Like & Follow 50 Akun, Dapat Rp300 rb!',
    goal: 'Engagement akun',
    category: 'konten',
    description: 'Tugas mudah dari rumah! Hubungi admin kami via WhatsApp untuk instruksi lengkap dan daftar akun.',
    online: true,
    location: 'Online',
    startDate: hariIni(-1),
    endDate: hariIni(6),
    durationMin: 15,
    slots: 50,
    baseFilled: 9,
    reward: 300000,
    difficulty: 'mudah',
    requirements: ['Punya WhatsApp'],
    objectives: ['Hubungi admin via WhatsApp', 'Like & follow 50 akun'],
    proof: { photo: true, video: false, gps: false, text: false, link: false },
    proofExample: 'Tangkapan layar.',
  }),
  q({
    id: 'q17',
    brandId: 'b1',
    title: 'Check-in & Foto Latte Art Favoritmu',
    goal: 'UGC foto produk di gerai',
    category: 'konten',
    description: 'Mampir ke Kopi Senja Pulomas, pesan latte apa saja, foto latte art-nya, dan unggah ke Instagram Story.',
    location: 'Kopi Senja Pulomas',
    mapPos: { x: 55, y: 47 },
    distanceKm: 0.8,
    radius: 100,
    startDate: hariIni(-1),
    endDate: hariIni(9),
    durationMin: 25,
    slots: 15,
    baseFilled: 0,
    reward: 50000,
    difficulty: 'mudah',
    requirements: ['Akun Instagram publik'],
    objectives: ['Datang ke Kopi Senja Pulomas', 'Foto latte art di meja', 'Unggah ke Instagram Story & tag @kopisenja.id'],
    proof: { photo: true, video: false, gps: true, text: false, link: true },
    proofExample: 'Foto latte art di meja gerai + tautan/tangkapan Story.',
    createdAt: hariIni(-1),
  }),
  q({
    id: 'q18',
    brandId: 'b6',
    title: 'Unboxing Produk Gadget Murah',
    goal: 'Konten unboxing',
    category: 'ulasan',
    description: 'Buat video unboxing produk aksesoris HP dari toko kami.',
    online: true,
    location: 'Online (produk dikirim)',
    startDate: hariIni(-2),
    endDate: hariIni(12),
    durationMin: 30,
    slots: 10,
    baseFilled: 2,
    reward: 60000,
    difficulty: 'mudah',
    requirements: ['Akun TikTok aktif'],
    objectives: ['Terima produk', 'Rekam video unboxing', 'Unggah ke TikTok'],
    proof: { photo: false, video: true, gps: false, text: false, link: true },
    proofExample: 'Tautan video unboxing di TikTok.',
  }),
]

/* =========================================================
   SUBMISSION / PARTISIPASI
   ========================================================= */

const CLEAN: Participation['checks'] = { gps: 'lolos', waktu: 'lolos', duplikat: 'lolos' }

type ParticipationKey = 'id' | 'questId' | 'playerId' | 'status' | 'takenAt'
type ParticipationSeed = Pick<Participation, ParticipationKey> & Partial<Omit<Participation, ParticipationKey>>

const p = (o: ParticipationSeed): Participation => ({
  progress: [],
  proof: null,
  checks: null,
  ai: null,
  rejectReason: '',
  attempts: 0,
  review: null,
  brandRating: null,
  paidAt: null,
  xpEarned: 0,
  ...o,
  autoApproveAt: o.submittedAt ? new Date(new Date(o.submittedAt).getTime() + RULES.autoApproveHours * 3600000).toISOString() : null,
})

type ProofExtra = { ts?: string; gps?: string; video?: string; text?: string; link?: string; gpsOk?: boolean; distM?: number }

const proof = (photos: string[], extra: ProofExtra = {}): Proof => ({
  photos: photos.map((name, i) => ({ name, ts: extra.ts || jam(-30 - i), gps: extra.gps || '-6.1944, 106.8890' })),
  video: extra.video || null,
  text: extra.text || '',
  link: extra.link || '',
  gps: { ok: extra.gpsOk ?? true, distM: extra.distM ?? 42 },
  ts: extra.ts || jam(-30),
})

export const seedParticipations = (): Participation[] => [
  // --- Player demo (w1)
  p({ id: 'p1', questId: 'q1', playerId: 'w1', status: 'berjalan', progress: [true, true, false, false], takenAt: hariIni(-2) }),
  p({
    id: 'p2',
    questId: 'q6',
    playerId: 'w1',
    status: 'ditinjau',
    progress: [true, true, true],
    takenAt: hariIni(-5),
    submittedAt: jam(-39),
    proof: proof(['struk-belanja.jpg', 'rak-produk.jpg'], { text: 'Pelayanan ramah, kasir cepat. Rak susu kosong di 2 baris.', distM: 18 }),
    checks: CLEAN,
    ai: { score: 96, notes: ['Foto unik (tidak ada duplikat)', 'Teks penilaian lengkap', 'Struk terbaca jelas'] },
  }),
  p({ id: 'p3', questId: 'q4', playerId: 'w1', status: 'selesai', progress: [true, true, true], takenAt: hariIni(-29), submittedAt: hariIni(-17), paidAt: hariIni(-16), xpEarned: 10, proof: proof([], { link: 'drive.google.com/poster-final', text: '3 variasi poster + file sumber.' }), checks: { gps: 'n/a', waktu: 'lolos', duplikat: 'lolos' }, review: { rating: 5, comment: 'Desainnya keren dan sesuai brand. Revisi cepat!', date: hariIni(-16) }, brandRating: { rating: 5, comment: 'Brief jelas, bayar cepat.' } }),
  p({ id: 'p4', questId: 'q11', playerId: 'w1', status: 'selesai', progress: [true, true, true], takenAt: hariIni(-27), submittedAt: hariIni(-21), paidAt: hariIni(-20), xpEarned: 7, checks: { gps: 'n/a', waktu: 'lolos', duplikat: 'lolos' }, review: { rating: 5, comment: 'Laporan bug sangat detail. Mantap!', date: hariIni(-20) }, brandRating: { rating: 4, comment: '' } }),
  p({ id: 'p5', questId: 'q12', playerId: 'w1', status: 'selesai', progress: [true, true], takenAt: hariIni(-19), submittedAt: hariIni(-13), paidAt: hariIni(-12), xpEarned: 10, checks: CLEAN, review: { rating: 4, comment: 'Profesional dan tepat waktu.', date: hariIni(-12) }, brandRating: null }),

  // --- Player lain di quest Kopi Senja (b1)
  p({
    id: 'p6',
    questId: 'q1',
    playerId: 'w2',
    status: 'ditinjau',
    progress: [true, true, true, true],
    takenAt: hariIni(-3),
    submittedAt: jam(-9),
    proof: proof(['struk-kopisenja.jpg', 'produk-pandan.jpg'], { video: 'review-pandan.mp4', link: 'tiktok.com/@sariw/video/7312', distM: 36, ts: jam(-9) }),
    checks: CLEAN,
    ai: { score: 94, notes: ['Foto unik', 'Tagar #SenjaPandan terdeteksi', 'Durasi video 42 detik'] },
  }),
  p({
    id: 'p7',
    questId: 'q1',
    playerId: 'w3',
    status: 'ditinjau',
    progress: [true, true, true, true],
    takenAt: hariIni(-3),
    submittedAt: jam(-30),
    proof: proof(['produk-pandan-2.jpg', 'struk.jpg'], { link: 'instagram.com/reel/Cx91', distM: 64, ts: jam(-30) }),
    checks: { gps: 'lolos', waktu: 'lolos', duplikat: 'gagal' },
    ai: { score: 58, notes: ['⚠️ Foto produk identik dengan submission lain (hash cocok)', 'Tagar terdeteksi', 'Video tidak dilampirkan'] },
  }),
  p({ id: 'p8', questId: 'q1', playerId: 'w4', status: 'selesai', progress: [true, true, true, true], takenAt: hariIni(-3), submittedAt: hariIni(-2), paidAt: hariIni(-1), xpEarned: 7, proof: proof(['produk-pandan-2.jpg'], { link: 'tiktok.com/@putri/video/88' }), checks: CLEAN, review: { rating: 5, comment: 'Kontennya estetik banget!', date: hariIni(-1) }, brandRating: { rating: 5, comment: 'Seru!' } }),
  p({ id: 'p9', questId: 'q1', playerId: 'w5', status: 'berjalan', progress: [true, false, false, false], takenAt: hariIni(-1) }),
  p({ id: 'p10', questId: 'q2', playerId: 'w5', status: 'berjalan', progress: [true, true, false, false], takenAt: hariIni(-1) }),
  p({ id: 'p11', questId: 'q2', playerId: 'w6', status: 'ditolak', progress: [true, true, true, true], takenAt: hariIni(-2), submittedAt: jam(-20), attempts: 1, rejectReason: 'Foto buram / tidak jelas — mohon unggah ulang foto dokumentasi.', proof: proof(['survei-1.jpg']), checks: CLEAN }),
  p({ id: 'p12', questId: 'q3', playerId: 'w7', status: 'berjalan', progress: [false, false, false, false], takenAt: hariIni(0, 8) }),
  p({ id: 'p13', questId: 'q4', playerId: 'w8', status: 'selesai', progress: [true, true, true], takenAt: hariIni(-30), submittedAt: hariIni(-18), paidAt: hariIni(-17), xpEarned: 10, checks: { gps: 'n/a', waktu: 'lolos', duplikat: 'lolos' }, review: { rating: 5, comment: 'Luar biasa!', date: hariIni(-17) } }),
  // > 48 jam tanpa review + cek bersih → akan lolos otomatis saat aplikasi dibuka
  p({ id: 'p14', questId: 'q2', playerId: 'w2', status: 'ditinjau', progress: [true, true, true, true], takenAt: hariIni(-3), submittedAt: jam(-50), proof: proof(['survei-kemang.jpg'], { link: 'forms.gle/rekap-sari', distM: 25 }), checks: CLEAN, ai: { score: 91, notes: ['Foto unik', 'Tautan rekap valid'] } }),
  // Sengketa terbuka
  p({ id: 'p15', questId: 'q1', playerId: 'w9', status: 'sengketa', progress: [true, true, true, true], takenAt: hariIni(-3), submittedAt: jam(-26), attempts: 1, rejectReason: 'Lokasi di luar radius', proof: proof(['produk.jpg'], { gpsOk: false, distM: 4100, link: 'tiktok.com/@andre/1' }), checks: { gps: 'gagal', waktu: 'lolos', duplikat: 'lolos' }, ai: { score: 63, notes: ['Lokasi 4,1 km dari gerai', 'Foto unik'] }, disputeId: 'd1' }),
]

export const seedDisputes = (): Dispute[] => [
  { id: 'd1', pid: 'p15', openedBy: 'player', reason: 'Saya benar-benar datang ke gerai Rawamangun, GPS HP saya sempat error. Ada struk dengan jam & alamat gerai sebagai bukti.', status: 'terbuka', createdAt: jam(-14), slaDue: jam(10) },
  { id: 'd0', pid: 'p13', openedBy: 'brand', reason: 'File sumber tidak dilampirkan.', status: 'selesai', winner: 'player', note: 'File sumber ternyata ada di folder kedua. Reward dibayarkan.', createdAt: hariIni(-18), slaDue: hariIni(-17), decidedAt: hariIni(-17) },
]

export const seedFraudFlags = (): FraudFlag[] => [
  { id: 'f1', playerId: 'w9', type: 'Lokasi palsu', severity: 'tinggi', detail: 'Aplikasi mock-location terdeteksi. Koordinat berpindah 40 km dalam 2 menit.', status: 'terbuka', date: jam(-13) },
  { id: 'f2', playerId: 'w11', relatedId: 'w10', type: 'Multi-akun', severity: 'tinggi', detail: 'Akun "Sinta L." dan "Sinta Lestari" login dari perangkat yang sama (ID a1b2…c3d).', status: 'terbuka', date: jam(-30) },
  { id: 'f3', playerId: 'w3', type: 'Foto duplikat', severity: 'sedang', detail: 'Hash foto submission p7 sama dengan submission Putri Ayu (p8).', status: 'terbuka', date: jam(-29), pid: 'p7' },
  { id: 'f4', playerId: 'w6', type: 'Batas quest harian', severity: 'rendah', detail: 'Mencoba mengambil 9 quest dalam 1 jam (batas 5/hari).', status: 'aman', date: hariIni(-6) },
  { id: 'f5', playerId: 'w12', type: 'Lokasi palsu', severity: 'tinggi', detail: 'Pola GPS tidak wajar di 6 submission berturut-turut.', status: 'diblokir', date: hariIni(-4), appeal: { text: 'Saya tidak memakai fake GPS. HP saya memang sering error lokasinya, saya bisa kirim bukti video.', status: 'menunggu', date: jam(-18) } },
]

export const seedReports = (): Report[] => [
  { id: 'r1', questId: 'q16', by: 'w5', reason: 'Meminta bayar di muka', note: 'Admin WA minta transfer Rp50.000 untuk "aktivasi".', status: 'terbuka', date: jam(-8) },
  { id: 'r2', questId: 'q16', by: 'w6', reason: 'Meminta bayar di muka', note: '', status: 'terbuka', date: jam(-5) },
  { id: 'r3', questId: 'q16', by: 'w2', reason: 'Penipuan atas nama brand', note: 'Mengaku partner resmi marketplace.', status: 'terbuka', date: jam(-3) },
]

export const seedInvites = (): Invite[] => []

export const seedWithdrawals = (): Withdrawal[] => [
  { id: 'wd1', playerId: 'w1', amount: 500000, date: hariIni(-15), bank: 'BCA •••• 4521', status: 'berhasil' },
  { id: 'wd2', playerId: 'w4', amount: 4800000, date: jam(-4), bank: 'BRI •••• 1180', status: 'berhasil', suspicious: 'Mendekati batas tarik harian' },
  { id: 'wd3', playerId: 'w10', amount: 950000, date: jam(-2), bank: 'DANA 0857••••', status: 'ditahan', suspicious: 'Akun terkait flag multi-akun' },
]

export const seedTargets = (): Record<string, SavingTarget> => ({
  w1: { name: 'Beli Laptop Baru', emoji: '💻', amount: 6000000, deadline: hariIni(75), createdAt: hariIni(-40) },
})

export const seedDailies = (): Daily[] => [
  { id: 'd-checkin', title: 'Check-in harian', xp: 1, done: true },
  { id: 'd-take', title: 'Ambil 1 quest baru', xp: 1, done: false },
  { id: 'd-submit', title: 'Kirim 1 bukti quest', xp: 2, done: false },
  { id: 'd-rate', title: 'Beri rating ke 1 brand', xp: 1, done: false },
]

export const seedBrandTx = (): BrandTx[] => [
  { id: 'bt1', brandId: 'b1', type: 'topup', label: 'Top up via Virtual Account BCA', amount: 10000000, date: hariIni(-35) },
  { id: 'bt2', brandId: 'b1', type: 'escrow', label: 'Escrow: Desain Poster Promo Gajian', amount: -1500000, date: hariIni(-32) },
  { id: 'bt3', brandId: 'b1', type: 'paket', label: 'Paket Bisnis (1 bulan)', amount: -1499000, date: hariIni(-10) },
  { id: 'bt4', brandId: 'b1', type: 'topup', label: 'Top up via Virtual Account Mandiri', amount: 6500000, date: hariIni(-6) },
  { id: 'bt5', brandId: 'b1', type: 'escrow', label: 'Escrow: Review Menu Baru', amount: -1200000, date: hariIni(-4) },
  { id: 'bt6', brandId: 'b1', type: 'escrow', label: 'Escrow: Survei Kepuasan Pelanggan', amount: -1000000, date: hariIni(-3) },
  { id: 'bt7', brandId: 'b1', type: 'escrow', label: 'Escrow: Barista Pop-up Akhir Pekan', amount: -1400000, date: hariIni(-1) },
  { id: 'bt8', brandId: 'b1', type: 'escrow', label: 'Escrow: Check-in & Foto Latte Art', amount: -750000, date: hariIni(-1) },
  { id: 'bt9', brandId: 'b9', type: 'topup', label: 'Top up via QRIS', amount: 700000, date: jam(-6) },
  { id: 'bt10', brandId: 'b9', type: 'escrow', label: 'Escrow: Ulasan Google Maps — Sambal Bu Rini', amount: -600000, date: jam(-5) },
  { id: 'bt11', brandId: 'b9', type: 'fee', label: 'Biaya layanan 5%', amount: -30000, date: jam(-5) },
]

export const seedNotifs = (): Notif[] => [
  { id: 'n1', role: 'player', to: 'w1', icon: 'quest', title: 'Quest baru di dekatmu', body: 'Check-in & Foto Latte Art Favoritmu — 0,8 km · Rp50.000', date: jam(-3), read: false, link: '/p/quest/q17' },
  { id: 'n2', role: 'player', to: 'w1', icon: 'review', title: 'Bukti sedang ditinjau', body: 'Segar Mart meninjau Mystery Shopper Cabang Bandung. Otomatis lolos bila tidak direview dalam 48 jam.', date: jam(-39), read: false, link: '/p/kerja/p2' },
  { id: 'n3', role: 'player', to: 'w1', icon: 'streak', title: 'Streak 4 hari! 🔥', body: '1 quest sempurna lagi untuk membuka bonus +2 XP per quest.', date: jam(-20), read: true, link: '/p/level' },
  { id: 'n4', role: 'player', to: 'w1', icon: 'money', title: 'Reward diterima', body: 'Rp750.000 dari Kopi Senja masuk ke dompetmu', date: hariIni(-16), read: true, link: '/p/dompet' },
  { id: 'n5', role: 'brand', to: 'b1', icon: 'review', title: 'Sari Wulandari mengirim bukti', body: 'Review Menu Baru: Es Kopi Gula Aren Pandan', date: jam(-9), read: false, link: '/b/tinjau/p6' },
  { id: 'n6', role: 'brand', to: 'b1', icon: 'warning', title: 'Cek otomatis menemukan masalah', body: 'Foto duplikat pada bukti Budi Santoso', date: jam(-30), read: false, link: '/b/tinjau/p7' },
  { id: 'n7', role: 'brand', to: 'b1', icon: 'dispute', title: 'Sengketa dibuka', body: 'Andre Wijaya mengajukan sengketa atas penolakan bukti. Admin akan memutuskan ≤24 jam.', date: jam(-14), read: true, link: '/b/tinjau/p15' },
  { id: 'n8', role: 'admin', to: 'admin', icon: 'report', title: '3 laporan untuk 1 quest', body: '"Like & Follow 50 Akun" — dugaan meminta bayar di muka', date: jam(-3), read: false, link: '/a/quest/q16' },
  { id: 'n9', role: 'admin', to: 'admin', icon: 'shield', title: 'KYB: nama mirip merek terlindungi', body: '"Kopi Senja Official Store" mirip dengan Kopi Senja (terverifikasi)', date: jam(-6), read: false, link: '/a/kyb/b8' },
]

export const seedAdminLog = (): AdminLogEntry[] => [
  { id: 'al1', action: 'Sengketa diputuskan', target: 'Desain Poster Promo Gajian · Intan Permata', note: 'Player menang — file sumber ada di folder kedua.', date: hariIni(-17), by: ADMIN_NAME },
  { id: 'al2', action: 'Akun diblokir', target: 'Rudi Hartono', note: 'Pola GPS tidak wajar di 6 submission.', date: hariIni(-4), by: ADMIN_NAME },
  { id: 'al3', action: 'KYB disetujui', target: 'Sambal Bu Rini', note: 'Dokumen lengkap, IG @sambalburini terverifikasi.', date: hariIni(-2), by: ADMIN_NAME },
]
