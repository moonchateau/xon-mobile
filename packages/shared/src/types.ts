/**
 * Domain types for the XON store. Derived from the seed data and reducer in
 * the mockup (src/data/mock.js, src/store/AppStore.jsx). These are also the
 * shapes a future backend API should return.
 *
 * Dates are ISO strings. Status values stay in Indonesian, as in the mockup.
 */

export type Role = 'player' | 'brand' | 'admin';
export type ISODate = string;

export type LevelId = 'bronze' | 'silver' | 'gold' | 'platinum';
export type Difficulty = 'mudah' | 'sedang' | 'sulit';
export type KategoriId = 'konten' | 'ulasan' | 'survei' | 'event' | 'mystery' | 'desain' | 'data';
export type PackageId = 'starter' | 'pro' | 'bisnis';

/* ---------------- Player ---------------- */

export type BankAccount = { type: 'bank' | 'ewallet'; label: string; number: string; name: string };

export type Kyc = {
  status: 'belum' | 'diproses' | 'lolos' | 'ditolak';
  nik?: string;
  dob?: string;
  liveness?: number;
  bank?: BankAccount;
  verifiedAt?: ISODate;
  note?: string;
  name?: string;
};

export type Wallet = { id: string; label: string; sub: string; name: string; em: string };

export type Streak = { days: number; total: number; perfect: boolean; bonus: boolean };

export type Player = {
  id: string;
  name: string;
  phone?: string;
  city: string;
  interests: KategoriId[];
  color: string;
  xp: number;
  reputation: number;
  rating: number;
  badges: string[];
  titleBadge?: string;
  streak?: Streak;
  referral?: { code: string; invited: number; qualified: number; xpEarned: number };
  kyc: Kyc;
  wallets?: Wallet[];
  push?: Record<'quest' | 'review' | 'wallet' | 'promo', boolean>;
  bio?: string;
  joined?: ISODate;
  device?: string;
  flagged?: boolean;
  blocked?: boolean;
  isNew?: boolean;
};

/* ---------------- Brand ---------------- */

export type OwnershipMethod = 'domain' | 'instagram' | 'tiktok' | (string & {});

export type Kyb = {
  status: 'belum' | 'diproses' | 'lolos' | 'ditolak';
  docs?: { nib?: boolean; npwp?: boolean; akta?: boolean };
  pic?: { name?: string; kyc?: boolean };
  agency?: boolean;
  letterOfAuthority?: boolean;
  ownership?: { method: OwnershipMethod; value: string; verified: boolean };
  profileComplete?: boolean;
  verifiedAt?: ISODate | null;
  submittedAt?: ISODate;
  note?: string;
};

export type Brand = {
  id: string;
  name: string;
  industry: string;
  city: string;
  email?: string;
  phone?: string;
  color: string;
  rating: number;
  reputation: number;
  package: PackageId;
  firstQuestApproved: boolean;
  totalQuests: number;
  bio?: string;
  website?: string;
  address?: string;
  kyb: Kyb;
  twoFA?: boolean;
  badBrand?: boolean;
  blocked?: boolean;
  similarTo?: string;
};

/* ---------------- Quest ---------------- */

export type ProofNeed = { photo: boolean; video: boolean; gps: boolean; text: boolean; link: boolean };

export type QuestStatus = 'aktif' | 'draf' | 'ditinjau_admin' | 'selesai' | 'takedown' | 'ditolak';

export type Quest = {
  id: string;
  brandId: string;
  title: string;
  goal?: string;
  category: KategoriId;
  description: string;
  location: string;
  online: boolean;
  /** Position on the simulated map, in % of its width/height. */
  mapPos: { x: number; y: number } | null;
  /** Real position for the GPS radius check (device mode 'asli'). Not in the mockup's seed data yet. */
  coords?: { lat: number; lng: number };
  radius: number;
  distanceKm: number | null;
  baseFilled: number;
  status: QuestStatus;
  funded: boolean;
  minLevel: LevelId;
  difficulty: Difficulty;
  durationMin: number;
  startDate: ISODate;
  endDate: ISODate;
  slots: number;
  reward: number;
  xp: number;
  requirements: string[];
  objectives: string[];
  proof: ProofNeed;
  proofExample?: string;
  /** Brand's player filter (BuatQuest); `minRating` 0 = any. */
  playerFilter?: { city: string; minRating: number };
  createdAt: ISODate;
  template?: string;
  adminNote?: string;
};

/* ---------------- Participation / submission ---------------- */

export type ParticipationStatus = 'berjalan' | 'ditinjau' | 'ditolak' | 'sengketa' | 'selesai';
export type CheckResult = 'lolos' | 'gagal' | 'n/a';
export type AutoChecks = { gps: CheckResult; waktu: CheckResult; duplikat: CheckResult };
export type AiAssist = { score: number; notes: string[] };

export type ProofPhoto = { name: string; ts: ISODate; gps: string; uri?: string };

export type Proof = {
  photos: ProofPhoto[];
  video: string | null;
  text: string;
  link: string;
  gps: { ok: boolean; distM: number } | null;
  ts: ISODate;
};

export type Review = { rating: number; comment: string; date: ISODate };

export type Participation = {
  id: string;
  questId: string;
  playerId: string;
  status: ParticipationStatus;
  progress: boolean[];
  takenAt: ISODate;
  lockedUntil?: ISODate;
  submittedAt?: ISODate;
  proof: Proof | null;
  checks: AutoChecks | null;
  ai: AiAssist | null;
  rejectReason: string;
  attempts: number;
  review: Review | null;
  brandRating: { rating: number; comment: string; date?: ISODate } | null;
  paidAt: ISODate | null;
  xpEarned: number;
  autoApproveAt: ISODate | null;
  autoApproved?: boolean;
  adminApproved?: boolean;
  disputeId?: string;
  final?: boolean;
};

/* ---------------- Trust & safety ---------------- */

export type Dispute = {
  id: string;
  pid: string;
  openedBy: 'player' | 'brand';
  reason: string;
  status: 'terbuka' | 'selesai';
  createdAt: ISODate;
  slaDue: ISODate;
  winner?: 'player' | 'brand';
  note?: string;
  decidedAt?: ISODate;
};

export type FraudFlag = {
  id: string;
  playerId: string;
  relatedId?: string;
  type: string;
  severity: 'rendah' | 'sedang' | 'tinggi';
  detail: string;
  status: 'terbuka' | 'aman' | 'diblokir';
  date: ISODate;
  pid?: string;
  appeal?: { text: string; status: 'menunggu' | 'diterima' | 'ditolak'; date: ISODate };
};

export type Report = {
  id: string;
  questId: string;
  by: string;
  reason: string;
  note: string;
  status: 'terbuka' | 'ditindak' | 'ditolak';
  date: ISODate;
};

export type Invite = {
  id: string;
  questId: string;
  playerId: string;
  brandId: string;
  status: 'terkirim' | 'diterima';
  date: ISODate;
};

/* ---------------- Money ---------------- */

export type Withdrawal = {
  id: string;
  playerId: string;
  amount: number;
  date: ISODate;
  bank: string;
  status: 'berhasil' | 'ditahan';
  suspicious?: string;
};

export type SavingTarget = { name: string; emoji: string; amount: number; deadline: ISODate; createdAt: ISODate };

export type Daily = { id: string; title: string; xp: number; done: boolean };

export type BrandTx = {
  id: string;
  brandId: string;
  type: 'topup' | 'escrow' | 'paket' | 'fee' | 'refund';
  label: string;
  amount: number;
  date: ISODate;
};

/* ---------------- Notifications & audit ---------------- */

export type NotifIcon =
  | 'quest' | 'review' | 'streak' | 'money' | 'warning' | 'dispute' | 'report' | 'shield'
  | 'user' | 'star' | 'reject' | 'level' | 'invite';

export type Notif = {
  id: string;
  role: Role;
  /** Player id, brand id, or 'admin'. */
  to: string;
  icon: NotifIcon;
  title: string;
  body: string;
  date: ISODate;
  read: boolean;
  /** Mockup route, e.g. '/p/quest/q17'. Mapped to app routes by the screens. */
  link?: string;
};

export type AdminLogEntry = { id: string; action: string; target: string; note: string; date: ISODate; by: string };

/* ---------------- Root state ---------------- */

export type Auth = {
  loggedIn: boolean;
  role: Role | null;
  onboarded: boolean;
  playerId: string;
  brandId: string;
};

export type AppState = {
  auth: Auth;
  players: Record<string, Player>;
  brands: Record<string, Brand>;
  quests: Quest[];
  participations: Participation[];
  disputes: Dispute[];
  fraudFlags: FraudFlag[];
  reports: Report[];
  invites: Invite[];
  withdrawals: Withdrawal[];
  targets: Record<string, SavingTarget>;
  dailies: Daily[];
  brandTx: BrandTx[];
  notifs: Notif[];
  adminLog: AdminLogEntry[];
};

/**
 * All data, without who's looking at it. The API sends a player or brand the part
 * they may see in this same shape (GET /v1/state), so the selectors work on it.
 */
export type Snapshot = Omit<AppState, 'auth'>;
