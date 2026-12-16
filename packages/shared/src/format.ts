/**
 * Port of d:\id-jobstreet\src\utils\format.js — same functions, same output.
 *
 * The mockup formats with `toLocaleString('id-ID')`. Intl support in Hermes
 * varies by platform, so the Indonesian formatting is done by hand here
 * (thousands '.', decimal ',', months "Jan … Des", time "09.05").
 * scripts/parity checks every function against the original on Node's full ICU.
 */

import { CHANGES } from './changes';

const DAY = 86400000;
const HOUR = 3600000;

const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const pad2 = (n: number) => String(n).padStart(2, '0');

/** `n.toLocaleString('id-ID', { maximumFractionDigits })` — default 3, like Intl. */
export function ribuan(n: number, maxFraction = 3): string {
  if (!Number.isFinite(n)) return String(n);
  const neg = n < 0;
  const fixed = Math.abs(n).toFixed(maxFraction);
  let [int, frac = ''] = fixed.split('.');
  frac = frac.replace(/0+$/, '');
  int = int.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const out = frac ? `${int},${frac}` : int;
  return neg && out !== '0' ? '-' + out : out;
}

/** Intl rounds half away from zero; toFixed can be off on binary halves (1.005). */
function roundTo(n: number, digits: number) {
  const f = 10 ** digits;
  return Math.sign(n) * Math.round(Math.abs(n) * f + 1e-9) / f;
}

export const rupiah = (n = 0) => 'Rp' + ribuan(Math.round(n), 0);

export const rupiahSingkat = (n = 0) => {
  if (n >= 1e6) return 'Rp' + ribuan(roundTo(n / 1e6, 1), 1) + ' jt';
  if (n >= 1e3) return 'Rp' + ribuan(Math.round(n / 1e3), 0) + ' rb';
  return 'Rp' + n;
};

/** "3 Des 2026" */
export const tanggal = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]} ${d.getFullYear()}`;
};

/** "3 Des" */
export const tanggalPendek = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]}`;
};

export const sisaHari = (iso: string) => Math.ceil((new Date(iso).setHours(23, 59, 59) - Date.now()) / DAY);

/** Is the last day over? */
export const lewatTenggat = (iso: string) => new Date(iso).setHours(23, 59, 59) < Date.now();

export const labelSisaHari = (iso: string) => {
  // sisaHari counts to the end of the day, so on the last day it still says 1
  const d = sisaHari(iso) - (CHANGES.enforceEndDate ? 1 : 0);
  if (d < 0) return 'Berakhir';
  if (d === 0) return 'Hari ini';
  if (d === 1) return 'Besok';
  return `${d} hari lagi`;
};

export const waktuLalu = (iso: string) => {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Baru saja';
  if (m < 60) return `${m} menit lalu`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} jam lalu`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d} hari lalu`;
  return tanggalPendek(iso);
};

export const hariIni = (offsetDays = 0, hour = 9) => {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  d.setHours(hour, 0, 0, 0);
  return d.toISOString();
};

export const toInputDate = (iso: string) => new Date(iso).toISOString().slice(0, 10);

export const angka = (s: unknown) => Number(String(s).replace(/\D/g, '')) || 0;

export const sapaan = () => {
  const h = new Date().getHours();
  if (h < 11) return 'Selamat pagi';
  if (h < 15) return 'Selamat siang';
  if (h < 18) return 'Selamat sore';
  return 'Selamat malam';
};

export const uid = (p = 'id') => p + Math.random().toString(36).slice(2, 8);

/** ISO string relative to now, in hours (negative = past). */
export const jam = (offsetHours = 0) => new Date(Date.now() + offsetHours * HOUR).toISOString();

export const sisaJam = (iso: string) => Math.ceil((new Date(iso).getTime() - Date.now()) / HOUR);

export const labelSisaJam = (iso: string) => {
  const h = sisaJam(iso);
  if (h <= 0) return 'Lewat batas';
  if (h < 24) return `${h} jam lagi`;
  return `${Math.floor(h / 24)} hari ${h % 24} jam lagi`;
};

/** "3 Des, 09.05" */
export const tanggalJam = (iso: string) => {
  const d = new Date(iso);
  return `${d.getDate()} ${BULAN[d.getMonth()]}, ${pad2(d.getHours())}.${pad2(d.getMinutes())}`;
};

/** "09.05" */
export const jamMenit = (iso: string) => {
  const d = new Date(iso);
  return `${pad2(d.getHours())}.${pad2(d.getMinutes())}`;
};

/** "03/12, 09.05" — proof photo stamp (ProofThumbs in the mockup). */
export const tanggalAngkaJam = (iso: string) => {
  const d = new Date(iso);
  return `${pad2(d.getDate())}/${pad2(d.getMonth() + 1)}, ${pad2(d.getHours())}.${pad2(d.getMinutes())}`;
};

export const usia = (dob: string) => {
  const d = new Date(dob);
  const n = new Date();
  let a = n.getFullYear() - d.getFullYear();
  if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--;
  return a;
};

export const isToday = (iso: string) => new Date(iso).toDateString() === new Date().toDateString();

export const durasi = (min: number) =>
  min >= 60 ? `${Math.round((min / 60) * 10) / 10} jam`.replace('.', ',') : `${min} menit`;
