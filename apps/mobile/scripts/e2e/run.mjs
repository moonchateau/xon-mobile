/**
 * The app against the server, as a person would use it: two phones (browser
 * windows), one a brand, one a player.
 *
 *   npm run e2e:server -w apps/api          # API on a throwaway database, port 3100
 *   npx expo start --web --port 8082        # the app
 *   APP_URL=http://localhost:8082 npm run e2e
 *
 * Restart the server before a second run: it starts over with the demo data.
 * Screenshots of every step go to scripts/e2e/out. `E2E_HEADED=1` shows the windows.
 */
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const APP_URL = process.env.APP_URL ?? 'http://localhost:8081';
const API_URL = process.env.API_URL ?? 'http://localhost:3100';
const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'out');
fs.mkdirSync(OUT, { recursive: true });
for (const f of fs.readdirSync(OUT)) fs.rmSync(path.join(OUT, f));

const browser = await chromium.launch({ channel: 'chrome', headless: !process.env.E2E_HEADED });
const errors = [];
let shots = 0;

async function phone(name) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  const page = await ctx.newPage();
  page.setDefaultTimeout(20000);
  page.on('console', (m) => {
    // The browser itself reports refused requests and lost connections; those are part of the test
    if ((m.type() === 'error' && !/Failed to load resource/.test(m.text())) || /text node/i.test(m.text())) errors.push(`${name}: ${m.text().split('\n')[0]}`);
  });
  page.on('pageerror', (e) => errors.push(`${name}: ${e.message}`));
  const text = (t, exact = false) => page.getByText(t, { exact }).filter({ visible: true });
  const p = {
    page,
    ctx,
    open: (route) => page.goto(APP_URL + route),
    tap: async (...texts) => {
      for (const t of texts) {
        await text(t).last().click();
        await page.waitForTimeout(350);
      }
    },
    tapExact: (t) => text(t, true).last().click(),
    fill: (placeholder, value) => page.getByPlaceholder(placeholder).filter({ visible: true }).last().fill(value),
    sees: (t) => text(t).first().waitFor({ timeout: 25000 }),
    shot: (label) => page.screenshot({ path: path.join(OUT, `${String(++shots).padStart(2, '0')}-${name}-${label}.png`) }),
    /** Dev menu → Server → connect. */
    connect: async () => {
      await p.open('/dev');
      await p.tapExact('Server');
      await p.fill('http://192.168.1.5:3000', API_URL);
      await p.tap('Sambungkan');
      await page.waitForURL((u) => !u.pathname.startsWith('/dev'));
      await page.waitForFunction(() => JSON.parse(localStorage.getItem('xon-data-source') ?? '{}').kind === 'server');
      await page.waitForTimeout(2000); // the splash
    },
  };
  return p;
}

async function step(title, run) {
  const t0 = Date.now();
  try {
    await run();
    console.log(`✓ ${title} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  } catch (e) {
    console.log(`✗ ${title}\n  ${e.message.split('\n').slice(0, 6).join('\n  ')}`);
    await Promise.all([brand, player].map((p) => p?.shot('gagal').catch(() => {})));
    process.exitCode = 1;
    throw e;
  }
}

let brand, player;
const QUEST = 'Tulis Ulasan Jujur di Google Maps — Kopi Senja';
try {
  await step('connect both phones from the dev menu', async () => {
    brand = await phone('brand');
    player = await phone('player');
    await brand.connect();
    await brand.sees('Lewati'); // nobody is logged in on the server yet: onboarding
    await player.connect();
  });

  await step('brand: wrong password is explained, then log in with 2FA', async () => {
    await brand.open('/masuk/brand');
    await brand.page.locator('input[type=password]').fill('salah-sekali');
    await brand.tapExact('Lanjut');
    await brand.fill('••••••', '000000');
    await brand.tap('Verifikasi & Masuk');
    await brand.sees('Email atau kata sandi salah');
    await brand.shot('login-salah');
    await brand.open('/masuk/brand');
    await brand.tapExact('Lanjut');
    await brand.sees('Server dev: 000000');
    await brand.fill('••••••', '000000');
    await brand.tap('Verifikasi & Masuk');
    await brand.sees('Selamat datang, Kopi Senja!');
    await brand.sees('Kopi Senja');
    await brand.shot('beranda');
  });

  await step('player: a number without an account is explained, then register → KYC', async () => {
    await player.open('/masuk/player');
    await player.fill('812 xxxx xxxx', '813 5555 6666');
    await player.tap('Kirim Kode OTP');
    const hint = await player.page.getByText(/Kodenya \d{6}/).textContent();
    const code = hint.match(/\d{6}/)[0];
    await player.sees(/Kirim ulang \(0:\d\d\)/);
    await player.shot('otp');
    await player.fill('••••••', code);
    await player.tap('Verifikasi & Masuk');
    await player.sees('Nomor ini belum terdaftar');
    await player.page.getByLabel('Kembali').filter({ visible: true }).last().click();
    await player.tap('Daftar sebagai player baru');
    await player.fill('Contoh: Ayu', 'Ayu Lestari');
    await player.fill('812 xxxx xxxx', '813 5555 6666');
    await player.tap('Kirim Kode OTP');
    await player.sees(`Kodenya ${code}`); // still valid, so no second message
    await player.fill('••••••', code);
    await player.tap('Verifikasi & Daftar');
    await player.sees('Lanjut ke Verifikasi Identitas');
    await player.shot('minat');
  });

  await step('player: the other way in, as the demo player', async () => {
    await player.open('/masuk/player');
    await player.tap('Kirim Kode OTP');
    const code = (await player.page.getByText(/Kodenya \d{6}/).textContent()).match(/\d{6}/)[0];
    await player.fill('••••••', code);
    await player.tap('Verifikasi & Masuk');
    await player.sees('Selamat datang kembali, Dimas!');
    await player.shot('beranda');
  });

  await step('brand: publish a quest from a template', async () => {
    await brand.open('/b/buat');
    await brand.tap('Template UMKM', 'Ulasan Google Maps');
    for (let i = 0; i < 4; i++) {
      if (await brand.page.getByText('Danai Escrow & Tayangkan').filter({ visible: true }).count()) break;
      await brand.tap('Lanjut ·');
    }
    await brand.shot('buat-tinjau');
    await brand.tap('Danai Escrow & Tayangkan');
    await brand.sees('Quest tayang!');
    await brand.shot('tayang');
  });

  await step('player: sees it without restarting, takes it, sends proof', async () => {
    await player.open('/p/jelajah');
    await player.sees(QUEST);
    await player.tap(QUEST);
    await player.tap('Ambil Quest', 'Saya memenuhi semua syarat quest ini', 'Saya setuju S&K XON', 'Ya, Ambil & Kunci Slot');
    await player.sees('Slot terkunci untukmu!');
    await player.tap('Mulai Kerjakan');
    await player.sees('Progres Quest');
    for (const box of await player.page.getByRole('checkbox').filter({ visible: true, hasNotText: 'hak pakai' }).all()) if ((await box.getAttribute('aria-checked')) !== 'true') await box.click();
    await player.page.waitForTimeout(1500);
    await player.shot('kerja');
    await player.tap('Deteksi lokasi saya');
    await player.page.waitForTimeout(1800);
    await player.tap('Ambil foto dari kamera', '📸 Jepret');
    await player.page.waitForTimeout(2800);
    await player.fill('https://…', 'maps.app.goo.gl/abc123');
    await player.tap('Saya memberi hak pakai konten');
    await player.tap('Kirim Bukti');
    await player.sees('Bukti terkirim!');
    await player.shot('bukti-terkirim');
  });

  await step('brand: gets it by itself, approves and pays', async () => {
    await brand.tap('Kembali ke Beranda');
    await brand.open('/b/quest');
    await brand.tap(QUEST);
    await brand.sees('Dimas Pratama');
    await brand.tap('Review 1 Bukti');
    await brand.sees('Setujui & Bayar');
    await brand.shot('tinjau');
    await brand.tap('Setujui & Bayar');
    await brand.page.waitForTimeout(500);
    await brand.shot('setujui');
    await brand.page.getByText(/^(Bayar|Setujui|Konfirmasi)/).filter({ visible: true }).last().click();
    await brand.sees('Disetujui & dibayar!');
  });

  await step('player: the money and the notification arrive within a poll', async () => {
    await player.tap('Lihat Status');
    await player.sees('Kirim Rating untuk Brand');
    await player.shot('dibayar');
    await player.tap('Kirim Rating untuk Brand');
    await player.sees('Terima kasih!');
    await player.open('/p/notifikasi');
    await player.sees('Reward diterima');
    await player.shot('notifikasi');
    await player.tap('Tandai dibaca');
  });

  await step('a refusal shows the reason: withdrawing twice from two windows', async () => {
    await player.open('/p/tarik');
    await player.tap('Tarik Rp');
    await player.page.waitForTimeout(600);
    // Meanwhile the balance is withdrawn elsewhere, until nothing more can be
    const as = { headers: { 'x-dev-actor': 'player:w1' } };
    const [wallet] = (await (await player.page.request.get(`${API_URL}/v1/state`, as)).json()).players.w1.wallets;
    let message = '';
    while (!message) {
      const res = await player.page.request.post(`${API_URL}/v1/me/withdrawals`, { ...as, data: { amount: 500_000, bank: `${wallet.label} ${wallet.sub}` } });
      if (!res.ok()) ({ message } = (await res.json()).error);
    }
    await player.tap('Konfirmasi & Tarik');
    await player.sees(message);
    await player.shot('tarik-ditolak');
  });

  await step('offline: a bar appears, the data stays; back online it goes away', async () => {
    await player.open('/p/beranda');
    await player.sees('Dimas');
    await player.ctx.setOffline(true);
    await player.sees('Tidak terhubung ke server');
    await player.shot('offline');
    await player.ctx.setOffline(false);
    await player.page.getByText('Tidak terhubung ke server').first().waitFor({ state: 'hidden', timeout: 25000 });
  });

  await step('stays logged in after a restart', async () => {
    await player.open('/');
    await player.page.waitForURL(/\/p\/beranda/);
    await player.sees('Dimas');
  });

  await step('dev menu: admin decision and role switch on the server', async () => {
    await player.open('/dev');
    await player.sees('menunggu');
    await player.shot('dev');
    await player.page.getByText('Setujui', { exact: true }).filter({ visible: true }).first().click();
    await player.sees('kini Brand Terverifikasi');
    await player.page.getByText('🏢 Brand').filter({ visible: true }).first().click();
    await player.page.waitForURL(/\/b\/beranda/);
    await player.sees('Kopi Senja');
    await player.shot('ganti-brand');
  });

  await step('brand sign-up with the real authenticator step', async () => {
    const p = await phone('baru');
    await p.connect();
    await p.open('/daftar/brand');
    await p.tap('Isi contoh', 'Lanjut · Dokumen Usaha', 'Unggah NIB', 'Unggah NPWP Usaha', 'Unggah Akta Pendirian', 'Lanjut · Penanggung Jawab');
    await p.fill('Nama lengkap penanggung jawab', 'Sari Wulandari');
    await p.tap('Ambil Foto KTP', 'Mulai Selfie Liveness');
    await p.page.waitForTimeout(1600);
    await p.tap('Lanjut · Kepemilikan Merek', 'Lewati');
    await p.sees('Kunci manual');
    await p.fill('••••••', '123123');
    await p.tap('Aktifkan 2FA');
    await p.sees('Kode authenticator salah');
    await p.shot('2fa');
    await p.fill('••••••', '000000');
    await p.tap('Aktifkan 2FA');
    await p.sees('2FA aktif.');
    await p.tap('Lanjut · Tinjau & Kirim', 'Saya menyetujui', 'Kirim Pengajuan');
    await p.sees('Pengajuan Terkirim!');
    await p.tap('Masuk ke Beranda Brand');
    await p.sees('Warung Kopi Nusa');
    await p.shot('beranda');
    await p.open('/b/profil');
    await p.tap('Keluar');
    await p.page.waitForURL(/\/peran/);
    const left = await p.page.evaluate(() => JSON.stringify(localStorage));
    if (/Kopi Nusa|"token/.test(left)) throw new Error('Data of the logged-out account is still on the phone');
  });

  await step('back to mock data: the sample data is as it was', async () => {
    await brand.open('/dev');
    await brand.tapExact('Contoh (HP)');
    await brand.tap('Pakai data contoh');
    await brand.page.waitForURL((u) => !u.pathname.startsWith('/dev'));
    await brand.page.waitForTimeout(2500);
    await brand.open('/masuk/player');
    await brand.sees('Kirim Kode OTP');
    await brand.tap('Kirim Kode OTP');
    await brand.sees('Demo: masukkan 6 digit angka apa saja');
  });
} catch {
  // Reported by step()
}
await browser.close();
if (errors.length) {
  console.log(`\n⚠ ${errors.length} console error(s):\n  ${[...new Set(errors)].join('\n  ')}`);
  process.exitCode = 1;
}
