/**
 * Screenshot comparison: web mockup vs. this app (Expo web), same phone viewport.
 *
 *   npx expo start --web            # in another terminal (serves http://localhost:8081)
 *   node scripts/compare/shoot.mjs  # all screens, or pass names: splash theme
 *
 * Writes scripts/compare/out/<name>.png — mockup on the left, app on the right.
 * Env: MOCKUP_URL (default: live GitHub Pages build), APP_URL, MOCKUP_SRC.
 *
 * Expo web is a stand-in for the phone: layout, colours and fonts match what
 * Expo Go renders, but always check the real device too.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

import { kitHtml } from './kit/build.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(here, 'out');
const MOCKUP_URL = process.env.MOCKUP_URL ?? 'https://moonchateau.github.io/xon-mockup/';
const APP_URL = process.env.APP_URL ?? 'http://localhost:8081';
const MOCKUP_SRC = process.env.MOCKUP_SRC ?? 'd:/id-jobstreet';
const W = 390;
const H = 844;

const SWATCHES = [
  ['bg', '--bg'], ['surface', '--surface'], ['surface-2', '--surface-2'], ['surface-3', '--surface-3'],
  ['line', '--line'], ['ink', '--ink'], ['ink-2', '--ink-2'], ['muted', '--muted'],
  ['primary', '--primary'], ['teal', '--teal'], ['success', '--success'], ['warning', '--warning'],
  ['danger', '--danger'], ['info', '--info'], ['bronze', '--bronze'], ['platinum', '--platinum'],
];

/** Reference page for the theme sheet, styled by the mockup's own styles.css. */
function themeHtml() {
  const css = fs.readFileSync(path.join(MOCKUP_SRC, 'src', 'styles.css'), 'utf8');
  const swatches = SWATCHES.map(
    ([name, v]) => `<div class="swatch"><i style="background:var(${v})"></i><span class="xs ink2" style="font-weight:600">${name}</span></div>`,
  ).join('');
  return fs
    .readFileSync(path.join(here, 'theme.html'), 'utf8')
    .replace('/*STYLES*/', () => css)
    .replace('<!--SWATCHES-->', swatches);
}

/**
 * Screens to compare. `mockup` is a hash route on the mockup (or `html` for a
 * reference page), `app` is the Expo Router path. `at` = ms to wait before the
 * shot (lets entry animations finish), `h` = viewport height for long screens.
 */
const kit = (page, h, extra = {}) => ({ name: `kit-${page}`, html: () => kitHtml(page), app: `/dev/kit?p=${page}`, at: 900, h, ...extra });

const SCREENS = [
  { name: 'splash', mockup: '#/', app: '/', at: 1300 },
  { name: 'theme', html: themeHtml, app: '/dev/tema', at: 800, h: 1480 },
  // Phase 3 component kit: the mockup's own components vs the native kit (scripts/compare/kit).
  kit('dasar', 1960),
  kit('progres', 2060),
  kit('form', 1560),
  kit('quest', 2050),
  // Full-height layout pages: tab bar, sticky top bar, CTA bar, sheet. `fixed` keeps the phone 844px tall.
  kit('tab', H, { fixed: true }),
  kit('brand', H, { fixed: true }),
  kit('detail', H, { fixed: true }),
  kit('sheet', H, { fixed: true, at: 1000 }),

  // Phase 4 auth. `act` drives both apps the same way (by visible text / placeholder) before the shot.
  { name: 'onboarding', mockup: '#/onboarding', app: '/onboarding', at: 1000 },
  { name: 'onboarding-3', mockup: '#/onboarding', app: '/onboarding', at: 600, act: (p) => tapAll(p, ['Lanjut', 'Lanjut']), after: 1000 },
  { name: 'peran', mockup: '#/peran', app: '/peran', at: 600 },
  { name: 'masuk-player', mockup: '#/masuk/player', app: '/masuk/player', at: 600 },
  { name: 'masuk-baru', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600 },
  { name: 'masuk-otp', mockup: '#/masuk/player', app: '/masuk/player', at: 600, act: (p) => tapAll(p, ['Kirim Kode OTP']), after: 400 },
  { name: 'masuk-brand', mockup: '#/masuk/brand', app: '/masuk/brand', at: 600 },
  { name: 'masuk-2fa', mockup: '#/masuk/brand', app: '/masuk/brand', at: 600, act: (p) => tapAll(p, ['Lanjut']), after: 400 },
  { name: 'minat', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: registerPlayer, after: 800 },
  { name: 'daftar-0', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, h: 1100 },
  { name: 'daftar-1', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 1), after: 700 },
  { name: 'daftar-2', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 2), after: 700 },
  { name: 'daftar-3', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 3), after: 700, h: 1000 },
  { name: 'daftar-4', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 4), after: 700 },
  { name: 'daftar-5', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 5), after: 700, h: 1000 },
  { name: 'sukses-brand', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: (p) => brandSteps(p, 6), after: 1200 },

  // Phase 5 Player. `login: 'player'` signs in as the demo player (Dimas) on fresh seed data first.
  // Group A — Beranda, Notifikasi, Level
  { name: 'p-beranda', mockup: '#/p/beranda', app: '/p/beranda', login: 'player', at: 900, h: 2600 },
  { name: 'p-notifikasi', mockup: '#/p/notifikasi', app: '/p/notifikasi', login: 'player', at: 900, h: 1200 },
  { name: 'p-level', mockup: '#/p/level', app: '/p/level', login: 'player', at: 900, h: 2800 },
  // end group A
  // Group B — Jelajah, Quest Saya, Detail Quest
  { name: 'p-jelajah', mockup: '#/p/jelajah', app: '/p/jelajah', login: 'player', at: 900, h: 2600 },
  { name: 'p-jelajah-peta', mockup: '#/p/jelajah?mode=peta', app: '/p/jelajah?mode=peta', login: 'player', at: 900, h: 1000 },
  { name: 'p-jelajah-filter', mockup: '#/p/jelajah', app: '/p/jelajah', login: 'player', at: 900, h: 844, act: (p) => p.getByLabel('Filter', { exact: true }).click(), after: 800 },
  { name: 'p-quest', mockup: '#/p/quest', app: '/p/quest', login: 'player', at: 900, h: 1000 },
  { name: 'p-quest-tinjau', mockup: '#/p/quest', app: '/p/quest', login: 'player', at: 900, h: 700, act: (p) => tapAll(p, ['Ditinjau'], false) },
  { name: 'p-quest-selesai', mockup: '#/p/quest', app: '/p/quest', login: 'player', at: 900, h: 1100, act: (p) => tapAll(p, ['Selesai'], false) },
  { name: 'p-detail', mockup: '#/p/quest/q5', app: '/p/quest/q5', login: 'player', at: 900, h: 2700 },
  { name: 'p-detail-level', mockup: '#/p/quest/q13', app: '/p/quest/q13', login: 'player', at: 900, h: 2700 },
  { name: 'p-detail-diambil', mockup: '#/p/quest/q1', app: '/p/quest/q1', login: 'player', at: 900, h: 2700 },
  { name: 'p-detail-ambil', mockup: '#/p/quest/q5', app: '/p/quest/q5', login: 'player', at: 900, h: 844, act: (p) => tapAll(p, ['Ambil Quest']), after: 800 },
  { name: 'p-detail-sukses', mockup: '#/p/quest/q5', app: '/p/quest/q5', login: 'player', at: 900, h: 844, act: takeQuest, after: 3500 },
  { name: 'p-detail-lapor', mockup: '#/p/quest/q5', app: '/p/quest/q5', login: 'player', at: 900, h: 844, act: (p) => p.getByLabel('Laporkan quest', { exact: true }).click(), after: 800 },
  // end group B
  // Group C — Kerjakan (Dimas: p1 berjalan q1, p2 ditinjau, p3/p4 selesai + dirating, p5 selesai belum dirating)
  { name: 'p-kerja', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 1700 },
  { name: 'p-kerja-lengkap', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 1900, act: kerjaTicked, after: 500 },
  { name: 'p-kerja-foto', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 844, act: async (p) => { await kerjaTicked(p); await tapAll(p, ['Ambil foto dari kamera'], false); }, after: 800 },
  { name: 'p-kerja-video', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 844, act: async (p) => { await kerjaTicked(p); await tapAll(p, ['Rekam video dari kamera'], false); }, after: 800 },
  { name: 'p-kerja-gps', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 1900, act: async (p) => { await kerjaTicked(p); await tapAll(p, ['Deteksi lokasi saya']); await p.waitForTimeout(1800); }, after: 300 },
  { name: 'p-kerja-bukti', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 2300, act: kerjaProof, after: 600 },
  { name: 'p-kerja-cek', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 844, act: async (p) => { await kerjaProof(p); await tapAll(p, ['Kirim Bukti']); await p.waitForTimeout(1000); }, after: 0 },
  { name: 'p-kerja-sukses', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 844, act: async (p) => { await kerjaProof(p); await tapAll(p, ['Kirim Bukti']); await p.waitForTimeout(3500); }, after: 800 },
  { name: 'p-kerja-batal', mockup: '#/p/kerja/p1', app: '/p/kerja/p1', login: 'player', at: 900, h: 844, act: (p) => tapAll(p, ['Batalkan quest']), after: 800 },
  { name: 'p-kerja-ditinjau', mockup: '#/p/kerja/p2', app: '/p/kerja/p2', login: 'player', at: 900, h: 1500 },
  { name: 'p-kerja-selesai', mockup: '#/p/kerja/p5', app: '/p/kerja/p5', login: 'player', at: 900, h: 1300 },
  { name: 'p-kerja-selesai-rating', mockup: '#/p/kerja/p3', app: '/p/kerja/p3', login: 'player', at: 900, h: 1300 },
  // end group C
  // Group D — Dompet, Tarik, Target, Profil
  { name: 'p-dompet', mockup: '#/p/dompet', app: '/p/dompet', login: 'player', at: 900, h: 1250 },
  { name: 'p-dompet-pending', mockup: '#/p/dompet', app: '/p/dompet', login: 'player', at: 900, h: 1000, act: (p) => tapAll(p, ['Status Pending'], false), after: 500 },
  { name: 'p-tarik', mockup: '#/p/tarik', app: '/p/tarik', login: 'player', at: 900, h: 900 },
  { name: 'p-tarik-confirm', mockup: '#/p/tarik', app: '/p/tarik', login: 'player', at: 900, h: 900, act: (p) => tapAll(p, ['Tarik Rp500.000']), after: 700 },
  { name: 'p-tarik-sukses', mockup: '#/p/tarik', app: '/p/tarik', login: 'player', at: 900, h: 900, act: (p) => tapAll(p, ['Tarik Rp500.000', 'Konfirmasi & Tarik']), after: 1000 },
  { name: 'p-target', mockup: '#/p/target', app: '/p/target', login: 'player', at: 1200, h: 1500 },
  { name: 'p-target-ubah', mockup: '#/p/target', app: '/p/target', login: 'player', at: 900, h: 1000, act: async (p) => { await p.getByLabel('Ubah target').click(); }, after: 700 },
  { name: 'p-profil', mockup: '#/p/profil', app: '/p/profil', login: 'player', at: 900, h: 2500 },
  { name: 'p-profil-rating', mockup: '#/p/profil', app: '/p/profil', login: 'player', at: 900, h: 1000, act: (p) => tapAll(p, ['Lihat semua']), after: 600 },
  // end group D
  // Group E — KYC
  { name: 'p-kyc-status', mockup: '#/p/kyc', app: '/p/kyc', login: 'player', at: 900, h: 900 },
  { name: 'p-kyc-intro', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 'intro'), after: 700, h: 1000 },
  { name: 'p-kyc-intro-on', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 'intro-on'), after: 700, h: 1000 },
  { name: 'p-kyc-0', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 0), after: 700 },
  { name: 'p-kyc-0-foto', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '0-foto'), after: 700 },
  { name: 'p-kyc-1', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 1), after: 700, h: 1000 },
  { name: 'p-kyc-1-nik', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '1-nik'), after: 700, h: 1000 },
  { name: 'p-kyc-1-muda', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '1-muda'), after: 700, h: 1000 },
  { name: 'p-kyc-2', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 2), after: 700 },
  { name: 'p-kyc-2-live', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '2-live'), after: 700 },
  { name: 'p-kyc-2-selesai', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '2-selesai'), after: 700 },
  { name: 'p-kyc-3', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 3), after: 700 },
  { name: 'p-kyc-3-cek', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '3-cek'), after: 700 },
  { name: 'p-kyc-3-beda', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, '3-beda'), after: 700 },
  { name: 'p-kyc-hasil', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 'hasil'), after: 500 },
  { name: 'p-kyc-ditolak', mockup: '#/masuk/player?baru=1', app: '/masuk/player?baru=1', at: 600, act: (p) => kycFlow(p, 'ditolak'), after: 500 },
  // end group E

  // Phase 6 Brand. `login: 'brand'` signs in as the demo brand (Kopi Senja) on fresh seed data first.
  // Group F — Beranda, Profil, KYB status, Notifikasi
  { name: 'b-beranda', mockup: '#/b/beranda', app: '/b/beranda', login: 'brand', at: 900, h: 1900 },
  { name: 'b-beranda-baru', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: async (p) => { await brandSteps(p, 6); await p.waitForTimeout(1500); await tapAll(p, ['Masuk ke Beranda Brand']); }, after: 1200 },
  { name: 'b-profil', mockup: '#/b/profil', app: '/b/profil', login: 'brand', at: 900, h: 2300 },
  { name: 'b-kyb', mockup: '#/b/kyb', app: '/b/kyb', login: 'brand', at: 900, h: 1500 },
  { name: 'b-kyb-baru', mockup: '#/daftar/brand', app: '/daftar/brand', at: 600, act: async (p) => { await brandSteps(p, 6); await p.waitForTimeout(1500); await tapAll(p, ['Masuk ke Beranda Brand']); await p.waitForTimeout(1200); await tapAll(p, ['Verifikasi usaha sedang ditinjau'], false); }, after: 1200 },
  // A new brand's KYB: ownership + 2FA are done at sign-up, so "Lengkapi" opens the profile sheet.
  ...['profil'].map((s, n) => ({
    name: `b-kyb-${s}`,
    mockup: '#/daftar/brand',
    app: '/daftar/brand',
    at: 600,
    h: 900,
    act: async (p) => {
      await brandSteps(p, 6);
      await p.waitForTimeout(1500);
      await tapAll(p, ['Masuk ke Beranda Brand']);
      await p.waitForTimeout(1200);
      await tapAll(p, ['Verifikasi usaha sedang ditinjau'], false);
      await p.waitForTimeout(1200);
      await p.getByText('Lengkapi', { exact: true }).nth(n).click();
    },
    after: 900,
  })),
  { name: 'b-notifikasi', mockup: '#/b/notifikasi', app: '/b/notifikasi', login: 'brand', at: 900, h: 1200 },
  // end group F
  // Group G — Quest Saya, Kelola Quest
  { name: 'b-quest', mockup: '#/b/quest', app: '/b/quest', login: 'brand', at: 900, h: 1100 },
  { name: 'b-quest-tinjau', mockup: '#/b/quest', app: '/b/quest', login: 'brand', at: 900, h: 1000, act: (p) => tapAll(p, [/^Review\s*\d*$/], false) },
  { name: 'b-quest-draf', mockup: '#/b/quest', app: '/b/quest', login: 'brand', at: 900, h: 700, act: (p) => tapAll(p, ['Draf'], false) },
  { name: 'b-quest-selesai', mockup: '#/b/quest', app: '/b/quest', login: 'brand', at: 900, h: 800, act: (p) => tapAll(p, ['Selesai'], false) },
  { name: 'b-kelola', mockup: '#/b/quest/q1', app: '/b/quest/q1', login: 'brand', at: 900, h: 1300 },
  { name: 'b-kelola-detail', mockup: '#/b/quest/q1', app: '/b/quest/q1', login: 'brand', at: 900, h: 1800, act: (p) => tapAll(p, ['Detail quest']), after: 300 },
  { name: 'b-kelola-sengketa', mockup: '#/b/quest/q1', app: '/b/quest/q1', login: 'brand', at: 900, h: 1300, act: (p) => tapAll(p, ['Sengketa'], false), after: 300 },
  { name: 'b-kelola-q2', mockup: '#/b/quest/q2', app: '/b/quest/q2', login: 'brand', at: 900, h: 1200 },
  { name: 'b-kelola-q3', mockup: '#/b/quest/q3', app: '/b/quest/q3', login: 'brand', at: 900, h: 1100 },
  { name: 'b-kelola-q13', mockup: '#/b/quest/q13', app: '/b/quest/q13', login: 'brand', at: 900, h: 1100 },
  { name: 'b-kelola-q17', mockup: '#/b/quest/q17', app: '/b/quest/q17', login: 'brand', at: 900, h: 1100 },
  { name: 'b-kelola-menu', mockup: '#/b/quest/q1', app: '/b/quest/q1', login: 'brand', at: 900, h: 844, act: (p) => p.locator('[aria-label="Menu"]').last().click(), after: 500 },
  { name: 'b-kelola-tutup', mockup: '#/b/quest/q1', app: '/b/quest/q1', login: 'brand', at: 900, h: 844, act: (p) => tapAll(p, ['Tutup']), after: 500 },
  // end group G
  // Group H — Buat Quest
  { name: 'b-buat', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 700 },
  { name: 'b-buat-template', mockup: '#/b/buat?template=1', app: '/b/buat?template=1', login: 'brand', at: 900, h: 1100 },
  { name: 'b-buat-0', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 900, act: (p) => buatSteps(p, 0), after: 500 },
  { name: 'b-buat-0-isi', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1000, act: (p) => buatSteps(p, 0, true), after: 500 },
  { name: 'b-buat-1', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1000, act: async (p) => { await buatSteps(p, 0, true); await buatNext(p); }, after: 700 },
  { name: 'b-buat-1-kosong', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 900, act: async (p) => { await buatSteps(p, 0, true); await buatNext(p); await p.getByLabel('Hapus').first().click(); }, after: 700 },
  { name: 'b-buat-2', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1700, act: (p) => buatSteps(p, 2, true), after: 700 },
  { name: 'b-buat-3', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1500, act: (p) => buatSteps(p, 3, true), after: 700 },
  { name: 'b-buat-3-saldo', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1500, act: async (p) => { await buatSteps(p, 3, true); await p.getByPlaceholder('0', { exact: true }).fill('5000000'); }, after: 700 },
  { name: 'b-buat-4', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1900, act: (p) => buatSteps(p, 4, true), after: 700 },
  { name: 'b-buat-4-moderasi', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 1900, act: async (p) => { await buatSteps(p, 0, true); await p.getByPlaceholder('Contoh: Review menu baru di gerai kami').fill('Promo judi online'); await buatNext(p, 4); }, after: 700 },
  { name: 'b-buat-sukses', mockup: '#/b/buat', app: '/b/buat', login: 'brand', at: 900, h: 844, act: async (p) => { await buatSteps(p, 4, true); await tapAll(p, ['Danai Escrow & Tayangkan']); }, after: 1500 },
  { name: 'b-buat-template-2', mockup: '#/b/buat?template=1', app: '/b/buat?template=1', login: 'brand', at: 900, h: 1700, act: (p) => tapAll(p, ['Ulasan Google Maps']), after: 700 },
  { name: 'b-buat-edit', mockup: '#/b/buat/q1', app: '/b/buat/q1', login: 'brand', at: 900, h: 1000 },
  { name: 'b-buat-edit-keluar', mockup: '#/b/buat/q1', app: '/b/buat/q1', login: 'brand', at: 900, h: 844, act: (p) => p.getByLabel('Kembali').first().click(), after: 800 },
  // end group H
  // Group I — Tinjau Bukti, Cari Player (Kopi Senja: p6 ditinjau bersih, p7 cek gagal, p8 selesai, p11 ditolak, p15 sengketa, p9 berjalan)
  { name: 'b-tinjau', mockup: '#/b/tinjau/p6', app: '/b/tinjau/p6', login: 'brand', at: 900, h: 2300 },
  { name: 'b-tinjau-gagal', mockup: '#/b/tinjau/p7', app: '/b/tinjau/p7', login: 'brand', at: 900, h: 2300 },
  { name: 'b-tinjau-selesai', mockup: '#/b/tinjau/p8', app: '/b/tinjau/p8', login: 'brand', at: 900, h: 1700 },
  { name: 'b-tinjau-ditolak', mockup: '#/b/tinjau/p11', app: '/b/tinjau/p11', login: 'brand', at: 900, h: 1700 },
  { name: 'b-tinjau-sengketa', mockup: '#/b/tinjau/p15', app: '/b/tinjau/p15', login: 'brand', at: 900, h: 2000 },
  { name: 'b-tinjau-berjalan', mockup: '#/b/tinjau/p9', app: '/b/tinjau/p9', login: 'brand', at: 900, h: 1000 },
  { name: 'b-tinjau-setuju', mockup: '#/b/tinjau/p6', app: '/b/tinjau/p6', login: 'brand', at: 900, h: 844, act: (p) => tapAll(p, ['Setujui & Bayar']), after: 800 },
  { name: 'b-tinjau-sukses', mockup: '#/b/tinjau/p6', app: '/b/tinjau/p6', login: 'brand', at: 900, h: 844, act: (p) => tapAll(p, ['Setujui & Bayar', 'Setujui, Bayar & Kirim Rating']), after: 1500 },
  { name: 'b-tinjau-tolak', mockup: '#/b/tinjau/p6', app: '/b/tinjau/p6', login: 'brand', at: 900, h: 844, act: (p) => tapAll(p, ['Tolak']), after: 800 },
  { name: 'b-tinjau-tolak-alasan', mockup: '#/b/tinjau/p6', app: '/b/tinjau/p6', login: 'brand', at: 900, h: 844, act: (p) => tapAll(p, ['Tolak', 'Foto buram / tidak jelas']), after: 800 },
  { name: 'b-player', mockup: '#/b/player', app: '/b/player', login: 'brand', at: 900, h: 1400 },
  { name: 'b-player-minat', mockup: '#/b/player', app: '/b/player', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Konten Kreator'], false), after: 600 },
  { name: 'b-player-undang', mockup: '#/b/player', app: '/b/player', login: 'brand', at: 900, h: 1000, act: (p) => tapAll(p, ['Sari Wulandari']), after: 800 },
  { name: 'b-player-terkirim', mockup: '#/b/player', app: '/b/player', login: 'brand', at: 900, h: 1000, act: (p) => tapAll(p, ['Sari Wulandari', 'Undang']), after: 800 },
  // end group I
  // Group J — Dompet, Top Up, Paket, Laporan
  { name: 'b-dompet', mockup: '#/b/dompet', app: '/b/dompet', login: 'brand', at: 900, h: 1500 },
  { name: 'b-dompet-bayar', mockup: '#/b/dompet', app: '/b/dompet', login: 'brand', at: 900, h: 1200, act: (p) => tapAll(p, ['Reward ke Player']), after: 500 },
  { name: 'b-topup', mockup: '#/b/topup', app: '/b/topup', login: 'brand', at: 900, h: 900 },
  { name: 'b-topup-isi', mockup: '#/b/topup', app: '/b/topup', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Rp10 jt', 'GoPay']), after: 500 },
  { name: 'b-topup-bayar', mockup: '#/b/topup', app: '/b/topup', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Top Up Rp2.500.000']), after: 700 },
  { name: 'b-topup-qris', mockup: '#/b/topup', app: '/b/topup', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['QRIS', 'Top Up Rp2.500.000']), after: 700 },
  { name: 'b-topup-sukses', mockup: '#/b/topup', app: '/b/topup', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Top Up Rp2.500.000', 'Saya Sudah Bayar']), after: 1000 },
  { name: 'b-paket', mockup: '#/b/paket', app: '/b/paket', login: 'brand', at: 900, h: 1300 },
  { name: 'b-paket-upgrade', mockup: '#/b/paket', app: '/b/paket', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Turun ke Starter']), after: 700 },
  { name: 'b-paket-ok', mockup: '#/b/paket', app: '/b/paket', login: 'brand', at: 900, h: 900, act: (p) => tapAll(p, ['Turun ke Pro', 'Konfirmasi']), after: 700 },
  { name: 'b-laporan', mockup: '#/b/laporan', app: '/b/laporan', login: 'brand', at: 900, h: 1500 },
  { name: 'b-laporan-q', mockup: '#/b/laporan/q1', app: '/b/laporan/q1', login: 'brand', at: 900, h: 2200 },
  // end group J
];

/* ---------- Shared interactions (same text and placeholders in both apps) ---------- */

/** Tap each visible text in turn (exact match; the last match wins, e.g. a button below a same-named title). */
async function tapAll(page, texts, exact = true) {
  for (const t of texts) {
    await page.getByText(t, { exact }).last().click();
    await page.waitForTimeout(450);
  }
}

/** Buat Quest: open "Buat dari awal", optionally "Isi contoh", then go `steps` steps on. */
async function buatSteps(page, steps, contoh = false) {
  await tapAll(page, ['Buat dari awal']);
  if (contoh) await tapAll(page, ['Isi contoh']);
  await buatNext(page, steps);
}

async function buatNext(page, n = 1) {
  for (let i = 0; i < n; i++) await tapAll(page, ['Lanjut ·'], false);
}

/** Kerjakan p1: tick the two open objectives so the proof form unlocks. */
async function kerjaTicked(page) {
  await tapAll(page, ['Unggah video Reels/TikTok min. 30 detik', 'Tag @kopisenja.id dan pakai tagar #SenjaPandan'], false);
}

/** Kerjakan p1: complete proof (GPS, photo, video, link, consent) up to the submit button. */
async function kerjaProof(page) {
  await kerjaTicked(page);
  await tapAll(page, ['Deteksi lokasi saya']);
  await page.waitForTimeout(1800);
  await tapAll(page, ['Ambil foto dari kamera', '📸 Jepret'], false);
  await page.waitForTimeout(2800);
  await tapAll(page, ['Rekam video dari kamera', '● Rekam 30 detik'], false);
  await page.waitForTimeout(2800);
  await page.getByPlaceholder('https://…').fill('tiktok.com/@dimas/video/123');
  await tapAll(page, ['Saya memberi hak pakai konten ini kepada brand dan tidak merekam orang lain tanpa izin.'], false);
}

/** Detail Quest: open the take sheet, tick both agreements and confirm. */
async function takeQuest(page) {
  await tapAll(page, ['Ambil Quest', 'Saya memenuhi semua syarat quest ini', 'Saya setuju S&K XON dan memberi hak pakai konten kepada brand', 'Ya, Ambil & Kunci Slot'], false);
}

async function registerPlayer(page) {
  await page.getByPlaceholder('Contoh: Ayu').fill('Ayu');
  await page.getByPlaceholder('812 xxxx xxxx').fill('812 1111 2222');
  await tapAll(page, ['Kirim Kode OTP']);
  await page.getByPlaceholder('••••••').fill('123456');
  await tapAll(page, ['Verifikasi & Daftar']);
}

/** Walk Daftar Brand up to `n` steps (6 = submitted), with the example data and the simulated checks. */
async function brandSteps(page, n) {
  const next = async (label) => tapAll(page, [label]);
  await tapAll(page, ['Isi contoh']);
  await page.waitForTimeout(2800); // let the toast go
  if (n < 1) return;
  await next('Lanjut · Dokumen Usaha');
  if (n < 2) return;
  // The mockup's upload button also holds its description, so match loosely.
  await tapAll(page, ['Unggah NIB', 'Unggah NPWP Usaha', 'Unggah Akta Pendirian'], false);
  await next('Lanjut · Penanggung Jawab');
  if (n < 3) return;
  await page.getByPlaceholder('Nama lengkap penanggung jawab').fill('Sari Wulandari');
  await tapAll(page, ['Ambil Foto KTP', 'Mulai Selfie Liveness']);
  await page.waitForTimeout(1600);
  await next('Lanjut · Kepemilikan Merek');
  if (n < 4) return;
  await page.getByPlaceholder('namabrand.id').fill('kopinusa.id');
  await tapAll(page, ['Cek verifikasi']);
  await page.waitForTimeout(1400);
  await next('Lanjut · Keamanan');
  if (n < 5) return;
  await page.getByPlaceholder('••••••').fill('123456');
  await tapAll(page, ['Aktifkan 2FA']);
  await page.waitForTimeout(1100);
  await next('Lanjut · Tinjau & Kirim');
  if (n < 6) return;
  await page.getByText('Saya menyetujui', { exact: false }).click();
  await page.waitForTimeout(300);
  await next('Kirim Pengajuan');
}

/**
 * Log in through the real login screen (same in both apps), so data starts
 * from the seed with the demo account: Dimas (player) or Kopi Senja (brand).
 * `prefix` is '#' on the mockup (hash routes).
 */
async function login(page, base, prefix, role) {
  await page.goto(base + prefix + '/masuk/' + role, { waitUntil: 'commit' });
  if (role === 'player') {
    await page.getByPlaceholder('812 xxxx xxxx').fill('812 3456 7890', { timeout: 60000 });
    await tapAll(page, ['Kirim Kode OTP']);
  } else {
    await tapAll(page, ['Lanjut']);
  }
  await page.getByPlaceholder('••••••').fill('123456');
  await tapAll(page, ['Verifikasi & Masuk']);
  await page.waitForTimeout(700); // let both apps persist the session
  await page.goto('about:blank'); // so the target loads fresh (no welcome toast)
}

/**
 * App console errors per screen. React Native Web only *warns* about bare text in a
 * View ("Unexpected text node"), which crashes Android ("Text strings must be
 * rendered within a <Text> component"), so every app error is reported.
 */
const appErrors = [];

async function shoot(browser, url, { html, at = 800, h = H, fixed, file, act, after = 600, login: role, base, prefix, name }) {
  const ctx = await browser.newContext({ viewport: { width: W, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  if (name) {
    page.on('console', (m) => {
      if (m.type() === 'error' || /text node/i.test(m.text())) appErrors.push(`${name}: ${m.text().split('\n')[0]}`);
    });
    page.on('pageerror', (e) => appErrors.push(`${name}: ${e.message}`));
  }
  if (html) {
    // Served from a throwaway origin (not about:blank) so pages can use localStorage.
    const body = await html();
    await page.route('http://reference.local/**', (route) => route.fulfill({ body, contentType: 'text/html; charset=utf-8' }));
    await page.goto('http://reference.local/', { waitUntil: 'networkidle' });
    // Let the page grow to its content instead of scrolling inside .screen.
    if (!fixed) await page.addStyleTag({ content: '.phone{height:auto!important}.screen{overflow:visible!important}' });
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(at);
  } else {
    if (role) await login(page, base, prefix, role);
    // Time the shot from navigation start: screens like the splash auto-advance,
    // so waiting for network idle first could miss them.
    // Both apps start their timers on mount, so count from the first rendered text.
    await page.goto(url, { waitUntil: 'commit' });
    await page.waitForFunction(() => (document.querySelector('#root')?.textContent ?? '').trim().length > 0, null, { polling: 50, timeout: 60000 });
    const t0 = Date.now();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(Math.max(0, at - (Date.now() - t0)));
  }
  if (act) {
    await act(page);
    await page.waitForTimeout(after);
  }
  await page.screenshot({ path: file });
  await ctx.close();
}

async function sideBySide(browser, name, left, right, h) {
  const b64 = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64');
  const ctx = await browser.newContext({ viewport: { width: W * 2 + 48, height: h + 40 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.setContent(`
    <body style="margin:0;background:#0b0f1c;font:600 13px system-ui;color:#b4bcd3">
      <div style="display:flex;gap:16px;padding:0 16px">
        <figure style="margin:0;width:${W}px"><figcaption style="height:28px;line-height:28px">MOCKUP · ${name}</figcaption><img src="${b64(left)}" width="${W}"></figure>
        <figure style="margin:0;width:${W}px"><figcaption style="height:28px;line-height:28px">APP · ${name}</figcaption><img src="${b64(right)}" width="${W}"></figure>
      </div>
    </body>`);
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: true });
  await ctx.close();
}

const only = process.argv.slice(2);
// Names or prefixes: `kit` runs every kit-* page.
const screens = only.length ? SCREENS.filter((s) => only.some((o) => s.name === o || s.name.startsWith(o + '-'))) : SCREENS;
fs.mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch({ channel: 'chrome' });
for (const s of screens) {
  const mFile = path.join(OUT, `${s.name}.mockup.png`);
  const aFile = path.join(OUT, `${s.name}.app.png`);
  const common = { at: s.at, h: s.h, act: s.act, after: s.after, login: s.login };
  await shoot(browser, MOCKUP_URL + (s.mockup ?? ''), { ...common, html: s.html, fixed: s.fixed, file: mFile, base: MOCKUP_URL, prefix: '#' });
  await shoot(browser, APP_URL + s.app, { ...common, file: aFile, base: APP_URL, prefix: '', name: s.name });
  await sideBySide(browser, s.name, mFile, aFile, s.h ?? H);
  console.log('✓', s.name, '→', path.join(OUT, `${s.name}.png`));
}
await browser.close();
if (appErrors.length) {
  console.log(`\n⚠ ${appErrors.length} app console error(s) — bare text in a View crashes Android:`);
  for (const e of [...new Set(appErrors)]) console.log('  ' + e);
  process.exitCode = 1;
}

// Group E helpers — KYC
/** New player → minat → KYC, then walk to `to` (same text and placeholders in both apps). */
async function kycFlow(page, to) {
  await registerPlayer(page);
  await tapAll(page, ['Jakarta Selatan', 'Konten Kreator', 'Lanjut ke Verifikasi Identitas']);
  await page.waitForTimeout(700);
  if (to === 'intro') return;
  await page.getByText('Saya setuju', { exact: false }).click();
  await page.waitForTimeout(300);
  if (to === 'intro-on') return;
  await tapAll(page, ['Mulai Verifikasi']);
  if (to === 0) return;
  await tapAll(page, ['Ambil Foto KTP']);
  if (to === '0-foto') return;
  await tapAll(page, ['Lanjut']);
  if (to === 1) return;
  if (to === '1-muda' || to === 'ditolak') await page.locator('input[type=date]').fill('2010-05-14');
  await tapAll(page, ['Cek NIK ke sumber resmi']);
  if (to === '1-nik') return; // still "Memeriksa…"
  await page.waitForTimeout(1600);
  if (to === '1-muda') return;
  if (to === 'ditolak') {
    await tapAll(page, ['Lanjutkan']);
    return;
  }
  await tapAll(page, ['Lanjut']);
  if (to === 2) return;
  await tapAll(page, ['Mulai Selfie']);
  if (to === '2-live') return;
  await page.waitForTimeout(3300);
  if (to === '2-selesai') return;
  await tapAll(page, ['Lanjut']);
  if (to === 3) return;
  if (to === '3-beda') await tapAll(page, ['Demo: simulasikan nama berbeda']);
  await page.getByPlaceholder('Contoh: 1234567890').fill('1234567890');
  await tapAll(page, ['Cek nama pemilik']);
  if (to === '3-cek') return;
  await page.waitForTimeout(1600);
  if (to === '3-beda') return;
  await tapAll(page, ['Selesaikan Verifikasi']);
}
// end group E helpers
