/**
 * Parity check: the mockup's original logic vs. this app's port.
 *
 *   npm run parity
 *
 * Bundles both sides with esbuild and runs them in one Node process with a
 * frozen clock and a seeded Math.random, so seed data and generated ids line
 * up. Then compares:
 *   1. format.js vs packages/shared/src/format.ts over thousands of inputs
 *   2. the reducer, state by state, over a scenario that uses every action
 *   3. every selector hook (rendered server-side inside the mockup's real
 *      provider) vs packages/shared/src/selectors.ts, after every step
 *
 * The mockup folder is only read: AppStore.jsx doesn't export its reducer,
 * so an esbuild plugin appends `export { reducer, seed }` in memory.
 */
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { SCENARIO } from './scenario.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, '../..');
const MOCKUP = (process.env.MOCKUP_SRC ?? 'D:/id-jobstreet').replace(/\\/g, '/');
const OUT = path.join(here, '.out');
fs.mkdirSync(OUT, { recursive: true });

/* ---------- Deterministic clock + randomness (shared by both sides) ---------- */

const RealDate = Date;
const START = new RealDate(2026, 11, 13, 10, 30, 0).getTime();
let NOW = START;
class FakeDate extends RealDate {
  constructor(...a) {
    if (a.length === 0) super(NOW);
    else super(...a);
  }
  static now() {
    return NOW;
  }
}
globalThis.Date = FakeDate;
const setNow = (t) => (NOW = t);

let seedState = 1;
const rng = () => {
  // mulberry32
  seedState |= 0;
  seedState = (seedState + 0x6d2b79f5) | 0;
  let t = Math.imul(seedState ^ (seedState >>> 15), 1 | seedState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
Math.random = rng;
const resetWorld = () => {
  seedState = 1;
  NOW = START;
};

/* ---------- Bundle both sides ---------- */

const exposeReducer = {
  name: 'expose-mockup-reducer',
  setup(build) {
    build.onLoad({ filter: /AppStore\.jsx$/ }, async (args) => ({
      contents: fs.readFileSync(args.path, 'utf8') + '\nexport { reducer, seed }\n',
      loader: 'jsx',
      resolveDir: path.dirname(args.path),
    }));
  },
};

/**
 * `--self-test`: plant one bug at a time in the app side (in memory only) and
 * make sure the comparison catches it. Proves the check isn't vacuous.
 */
const MUTATIONS = [
  { file: '../../packages/shared/src/reducer.ts', from: 'streak.total >= RULES.streakQuests', to: 'streak.total > RULES.streakQuests', what: 'streak bonus off by one' },
  { file: '../../packages/shared/src/reducer.ts', from: 'a.rating <= 2 ? -4 : 0', to: 'a.rating < 2 ? -4 : 0', what: 'brand reputation penalty off by one' },
  { file: '../../packages/shared/src/selectors.ts', from: "['berjalan', 'ditinjau', 'ditolak', 'sengketa'].includes(p.status))\n    .map((p) => ({ p, q:", to: "['berjalan', 'ditinjau', 'ditolak'].includes(p.status))\n    .map((p) => ({ p, q:", what: 'pending balance ignores disputes' },
  { file: '../../packages/shared/src/format.ts', from: "'Agu'", to: "'Ags'", what: 'wrong month abbreviation' },
  { file: '../../packages/shared/src/mock.ts', from: 'reward: 150000,', to: 'reward: 150001,', what: 'seed data typo' },
];
const mutation = process.env.PARITY_MUTATION != null ? MUTATIONS[Number(process.env.PARITY_MUTATION)] : null;
const mutate = {
  name: 'mutate-app',
  setup(build) {
    if (!mutation) return;
    const target = path.join(root, mutation.file).replace(/\\/g, '/').toLowerCase();
    build.onLoad({ filter: /\.tsx?$/ }, (args) => {
      if (args.path.replace(/\\/g, '/').toLowerCase() !== target) return undefined;
      const src = fs.readFileSync(args.path, 'utf8');
      if (!src.includes(mutation.from)) throw new Error(`self-test: pattern not found in ${mutation.file}`);
      return { contents: src.replace(mutation.from, mutation.to), loader: 'ts' };
    });
  },
};

if (process.argv.includes('--self-test')) {
  const { spawnSync } = await import('node:child_process');
  let caught = 0;
  for (let i = 0; i < MUTATIONS.length; i++) {
    const r = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], { env: { ...process.env, PARITY_MUTATION: String(i) }, encoding: 'utf8' });
    const detected = r.status === 1 && /comparisons differ/.test(r.stdout);
    if (detected) caught++;
    console.log(`${detected ? '✓ caught' : '✗ MISSED'}: ${MUTATIONS[i].what}${detected ? '' : '\n' + r.stdout + r.stderr}`);
  }
  console.log(`\nself-test: ${caught}/${MUTATIONS.length} planted bugs detected`);
  process.exit(caught === MUTATIONS.length ? 0 : 1);
}

async function bundle(name, contents, resolveDir, extra = {}) {
  const outfile = path.join(OUT, `${name}${process.env.PARITY_MUTATION ?? ''}.mjs`);
  await esbuild.build({
    stdin: { contents, resolveDir, loader: 'tsx' },
    bundle: true,
    platform: 'node',
    format: 'esm',
    outfile,
    jsx: 'automatic',
    logLevel: 'error',
    define: { 'process.env.NODE_ENV': '"production"' },
    // Lets bundled CommonJS (react-dom/server) require Node built-ins.
    banner: { js: "import { createRequire as __cr } from 'node:module'; const require = __cr(import.meta.url);" },
    ...extra,
  });
  return import(pathToFileURL(outfile).href + `?t=${RealDate.now()}`);
}

const mockup = await bundle(
  'mockup',
  `export * as fmt from '${MOCKUP}/src/utils/format.js'
   export * as mock from '${MOCKUP}/src/data/mock.js'
   export * as store from '${MOCKUP}/src/store/AppStore.jsx'
   export { createElement } from 'react'
   export { renderToString } from 'react-dom/server'`,
  path.join(MOCKUP, 'src'),
  { plugins: [exposeReducer] },
);
const app = await bundle(
  'app',
  `export * as fmt from '@xon/shared/format'
   export * as mock from '@xon/shared/mock'
   export * as reducer from '@xon/shared/reducer'
   export * as sel from '@xon/shared/selectors'
   export { CHANGES } from '@xon/shared/changes'
   export * as store from './src/store/store'
   export * as api from './src/services/api/local'
   export * as autoCheck from './src/services/autoCheck'
   export * as delay from './src/services/delay'`,
  root,
  { tsconfig: path.join(root, 'tsconfig.json'), plugins: [mutate] },
);

// Rules changed on purpose since the port: off here, so the rest is compared 1:1.
for (const k of Object.keys(app.CHANGES)) app.CHANGES[k] = false;

/* ---------- Comparison helpers ---------- */

const stable = (v) =>
  JSON.stringify(v, (_k, x) =>
    x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.keys(x).sort().map((k) => [k, x[k]])) : x,
  );

let failures = 0;
let checks = 0;
function same(label, a, b) {
  checks++;
  const sa = stable(a);
  const sb = stable(b);
  if (sa === sb) return true;
  failures++;
  if (failures <= 15) {
    let i = 0;
    while (i < sa.length && sa[i] === sb[i]) i++;
    console.log(`✗ ${label}\n    mockup: …${sa.slice(Math.max(0, i - 80), i + 120)}\n    app:    …${sb.slice(Math.max(0, i - 80), i + 120)}`);
  }
  return false;
}

/* ---------- 1. format ---------- */

function checkFormat() {
  const M = mockup.fmt;
  const A = app.fmt;
  const nums = [0, 1, 5, 999, 1000, 1001, 1499, 1500, 25000, 49999, 999499, 999500, 999999, 1e6, 1049999, 1050000, 1250000, 1499000, 12345678, 2.5, 3.5, -1500];
  for (let i = 0; i < 3000; i++) nums.push(Math.floor(rng() * 10 ** (1 + Math.floor(rng() * 9))));
  for (let i = 0; i < 500; i++) nums.push(Math.round(rng() * 1e7) / 100);
  for (const n of nums) {
    same(`rupiah(${n})`, M.rupiah(n), A.rupiah(n));
    if (n >= 0) same(`rupiahSingkat(${n})`, M.rupiahSingkat(n), A.rupiahSingkat(n));
    if (Number.isInteger(n)) same(`ribuan(${n})`, n.toLocaleString('id-ID'), A.ribuan(n));
  }
  same('rupiah()', M.rupiah(), A.rupiah());

  const isoList = [];
  for (let i = 0; i < 3000; i++) isoList.push(new RealDate(new RealDate(2025, 0, 1).getTime() + rng() * 4 * 365 * 86400000).toISOString());
  isoList.push(new RealDate(2026, 0, 1, 0, 0).toISOString(), new RealDate(2026, 11, 31, 23, 59).toISOString());
  for (const iso of isoList) {
    for (const f of ['tanggal', 'tanggalPendek', 'tanggalJam', 'jamMenit', 'toInputDate', 'isToday', 'sisaHari', 'labelSisaHari', 'waktuLalu', 'sisaJam', 'labelSisaJam', 'usia'])
      same(`${f}(${iso})`, M[f](iso), A[f](iso));
    same(`tanggalAngkaJam(${iso})`, new RealDate(iso).toLocaleString('id-ID', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }), A.tanggalAngkaJam(iso));
  }
  // Relative helpers, at several times of day.
  for (const h of [0, 6, 10, 11, 14, 15, 17, 18, 23]) {
    setNow(new RealDate(2026, 11, 13, h, 15).getTime());
    same(`sapaan@${h}`, M.sapaan(), A.sapaan());
    for (const d of [-30, -1, 0, 1, 7]) same(`hariIni(${d})@${h}`, M.hariIni(d), A.hariIni(d));
    for (const hh of [-50, -1, 0, 3, 30]) same(`jam(${hh})@${h}`, M.jam(hh), A.jam(hh));
  }
  for (const m of [0, 5, 30, 59, 60, 90, 125, 180, 600, 1200]) same(`durasi(${m})`, M.durasi(m), A.durasi(m));
  for (const s of ['Rp1.250.000', '12a3', '', 'abc', 750000]) same(`angka(${s})`, M.angka(s), A.angka(s));
  resetWorld();
}

/* ---------- 2 + 3. reducer + selectors ---------- */

function mockupSelectors(state, roleView) {
  const { createElement, renderToString, store } = mockup;
  globalThis.localStorage = { getItem: () => JSON.stringify(state), setItem() {} };
  let out;
  function Probe() {
    const me = store.useMe();
    const h = store.useQuestHelpers();
    const pf = Object.fromEntries(Object.keys(state.players).map((id) => [id, store.usePlayerFinance(id)]));
    const pfMe = store.usePlayerFinance();
    const bf = Object.fromEntries(Object.keys(state.brands).map((id) => [id, store.useBrandFinance(id)]));
    const bfMe = store.useBrandFinance();
    const subs = store.useBrandSubmissions();
    const admin = store.useAdminStats();
    const unread = { player: store.useUnread('player'), brand: store.useUnread('brand'), admin: store.useUnread('admin') };
    out = { me, helpers: evalHelpers(h, state), pf, pfMe, bf, bfMe, subs, admin, unread, roleView };
    return null;
  }
  renderToString(createElement(store.AppStoreProvider, null, createElement(Probe)));
  delete globalThis.localStorage;
  return out;
}

function appSelectors(state, roleView) {
  const S = app.sel;
  const h = S.selectQuestHelpers(state);
  return {
    me: S.selectMe(state),
    helpers: evalHelpers(h, state),
    pf: Object.fromEntries(Object.keys(state.players).map((id) => [id, S.selectPlayerFinance(state, id)])),
    pfMe: S.selectPlayerFinance(state),
    bf: Object.fromEntries(Object.keys(state.brands).map((id) => [id, S.selectBrandFinance(state, id)])),
    bfMe: S.selectBrandFinance(state),
    subs: S.selectBrandSubmissions(state),
    admin: S.selectAdminStats(state),
    unread: { player: S.selectUnread(state, 'player'), brand: S.selectUnread(state, 'brand'), admin: S.selectUnread(state, 'admin') },
    roleView,
  };
}

/** Turn the helper functions into plain data by calling them for every entity. */
function evalHelpers(h, state) {
  return {
    takenToday: h.takenToday,
    perQuest: state.quests.map((q) => ({
      id: q.id,
      filled: h.filled(q),
      canTake: h.canTake(q),
      mine: h.myParticipation(q.id)?.id ?? null,
      invited: h.invitedTo(q.id)?.id ?? null,
      participants: h.participantsOf(q.id).map((p) => p.id),
      brand: h.brandOf(q)?.id,
    })),
    perP: state.participations.map((p) => ({ id: p.id, found: h.participation(p.id)?.id, q: h.quest(p.questId)?.id, pl: h.playerOf(p.playerId)?.id })),
  };
}

function runScenario(reducer, seed) {
  resetWorld();
  let state = seed();
  const snaps = [{ label: 'seed', state }];
  for (const step of SCENARIO) {
    if (step.advanceHours) {
      setNow(NOW + step.advanceHours * 3600000);
      snaps.push({ label: `+${step.advanceHours}h`, state });
      continue;
    }
    state = reducer(state, step);
    snaps.push({ label: step.type, state, now: NOW });
  }
  return snaps;
}

checkFormat();
const fmtFailures = failures;
console.log(`format: ${checks} comparisons, ${fmtFailures} differences`);

const mSnaps = runScenario(mockup.store.reducer, mockup.store.seed);
const aSnaps = runScenario(app.reducer.reducer, app.reducer.seed);
const before = checks;
const beforeFail = failures;
same('scenario length', mSnaps.length, aSnaps.length);
for (let i = 0; i < mSnaps.length; i++) {
  same(`state after step ${i} (${mSnaps[i].label})`, mSnaps[i].state, aSnaps[i].state);
}
console.log(`reducer: ${mSnaps.length} states over ${SCENARIO.length} steps, ${failures - beforeFail} differences`);

const selBefore = failures;
for (let i = 0; i < mSnaps.length; i++) {
  setNow(mSnaps[i].now ?? START);
  // Same state for both, so only the selector logic is compared.
  const st = mSnaps[i].state;
  same(`selectors after step ${i} (${mSnaps[i].label})`, mockupSelectors(st), appSelectors(st));
}
console.log(`selectors: ${mSnaps.length} states, ${failures - selBefore} differences`);

// The scenario must actually reach the edge cases it was written for.
const beforeReset = mSnaps[mSnaps.length - 2].state;
const notifTitles = beforeReset.notifs.map((n) => n.title);
const sanity = {
  'streak bonus unlocked': notifTitles.includes('Bonus streak aktif! 🔥'),
  'level-up to Silver': notifTitles.includes('Naik ke level Silver! 🥈'),
  'b4 becomes BAD BRAND': beforeReset.brands.b4.badBrand === true && mSnaps[0].state.brands.b4.badBrand !== true,
  '48 h auto-approve paid out': beforeReset.participations.some((p) => p.autoApproved),
  'dispute won by player': beforeReset.participations.some((p) => p.adminApproved),
  'dispute won by brand (final)': beforeReset.participations.some((p) => p.final),
  'escrow refunds': beforeReset.brandTx.filter((t) => t.type === 'refund').length >= 2,
  'first quest sent to admin': mSnaps.some((s) => s.state.quests.some((q) => q.id === 'qa2' && q.status === 'ditinjau_admin')),
  'invite accepted': beforeReset.invites.some((i) => i.status === 'diterima'),
  'quest taken down': beforeReset.quests.some((q) => q.status === 'takedown'),
};
for (const [k, ok] of Object.entries(sanity)) same(`scenario reaches: ${k}`, true, ok);
console.log(`scenario sanity: ${Object.values(sanity).filter(Boolean).length}/${Object.keys(sanity).length} edge cases reached`);

/* ---------- 4. API layer: what XonApi dispatches must behave like the mockup ---------- */

async function checkApi() {
  resetWorld();
  const st = app.store.createStore(app.reducer.seed());
  const log = [];
  const dispatch = (a) => {
    log.push(structuredClone(a));
    st.dispatch(a);
  };
  app.delay.setSimulatedDelayScale(0);
  const api = app.api.createLocalApi({ dispatch, getState: st.getState, autoCheck: app.autoCheck.simulatedAutoCheck });
  const admin = app.api.createAdminSimulator(dispatch);
  const demo = app.api.createDemoControls(dispatch);
  const proof = { photos: [{ name: 'foto-1.jpg', ts: '2026-12-13T03:40:00.000Z', gps: '-6.1944, 106.8890' }], video: null, text: '', link: 'ig.com/p/1', gps: { ok: true, distM: 38 }, ts: '2026-12-13T03:41:00.000Z' };
  const { id: _drop, ...questDraft } = SCENARIO.find((x) => x.type === 'SAVE_QUEST').quest;

  await api.completeOnboarding();
  same('loginBrand → demo brand', { brandId: 'b1', name: 'Kopi Senja' }, await api.loginBrand({ email: 'ops@kopisenja.id', password: 'rahasia123', code: '123456' }));
  const { questId } = await api.saveQuest({ quest: questDraft });
  same('saveQuest returns a stored quest', true, st.getState().quests.some((q) => q.id === questId && q.status === 'aktif' && q.funded));
  demo.switchRole({ role: 'player' });
  const { pid } = await api.takeQuest({ questId, playerId: 'w1' });
  same('takeQuest returns the participation', 'berjalan', st.getState().participations.find((p) => p.id === pid)?.status);
  for (let i = 0; i < 4; i++) await api.toggleObjective({ pid, index: i });
  const res = await api.submitProof({ pid, proof });
  // Exactly what Kerjakan.jsx afterChecks() builds for a photo + GPS + link quest.
  same('submitProof checks', { gps: 'lolos', waktu: 'lolos', duplikat: 'lolos' }, res.checks);
  same('submitProof ai', { score: 92, notes: ['Foto unik (tidak ada duplikat)', 'Bukti lengkap: foto, GPS, tautan', 'Sesuai contoh bukti'] }, res.ai);
  demo.switchRole({ role: 'brand' });
  await api.approveWork({ pid, rating: 5, comment: 'Mantap' });
  await api.rateBrand({ pid, rating: 4, comment: '' });
  const { pid: pid2 } = await api.takeQuest({ questId: 'q17', playerId: 'w1' });
  await api.submitProof({ pid: pid2, proof });
  await api.rejectWork({ pid: pid2, reason: 'Foto buram / tidak jelas' });
  const { disputeId } = await api.openDispute({ pid: pid2, reason: 'GPS error' });
  same('openDispute returns the dispute', 'terbuka', st.getState().disputes.find((d) => d.id === disputeId)?.status);
  admin.resolveDispute({ disputeId, winner: 'player', note: 'ok' });
  await api.setProfile({ playerId: 'w1', data: { city: 'Depok' } });
  await api.togglePush({ playerId: 'w1', key: 'promo' });
  await api.setTitleBadge({ playerId: 'w1', badge: 'pionir' });
  await api.withdraw({ playerId: 'w1', amount: 60000, bank: 'BCA •••• 4521' });
  await api.setTarget({ playerId: 'w1', target: { name: 'HP', emoji: '📱', amount: 3000000, deadline: '2027-03-01T02:00:00.000Z', createdAt: '2026-12-13T03:30:00.000Z' } });
  await api.reportQuest({ questId: 'q18', playerId: 'w1', reason: 'Lainnya', note: '' });
  await api.cancelParticipation({ pid: 'p1' });
  await api.requestOtp({ phone: '081200001111' });
  const { playerId } = await api.registerPlayer({ name: 'Tes Baru', phone: '081200001111', code: '123456' });
  same('registerPlayer logs in as the new player', playerId, st.getState().auth.playerId);
  await api.setKyc({ playerId, kyc: { status: 'lolos', name: 'Tes Baru', nik: '3175••••••••0007', dob: '2000-05-14', liveness: 97, bank: { type: 'bank', label: 'BCA', number: '•••• 1234', name: 'Tes Baru' } } });
  const { brandId } = await api.registerBrand({ brand: { name: 'Toko Tes', industry: 'Ritel', city: 'Depok', email: 'a@b.id', color: '#7C3AED', bio: '', kyb: { status: 'diproses', docs: { nib: true, npwp: true, akta: true }, pic: { name: 'Tes', kyc: true } }, twoFA: true } });
  same('registerBrand logs in as the new brand', brandId, st.getState().auth.brandId);
  admin.kybDecision({ brandId, approve: true, note: '' });
  await api.updateBrand({ brandId, data: { website: 'tes.id' } });
  const { questId: q2 } = await api.saveQuest({ quest: { ...questDraft, brandId } });
  same('first quest goes to admin review', 'ditinjau_admin', st.getState().quests.find((q) => q.id === q2)?.status);
  admin.questDecision({ questId: q2, approve: true, note: '' });
  await api.closeQuest({ questId: q2 });
  await api.deleteQuest({ questId: 'q13' });
  await api.topup({ brandId, amount: 500000, method: 'QRIS' });
  await api.setPackage({ brandId, package: 'pro' });
  await api.invitePlayer({ questId: 'q2', playerId: 'w4' });
  admin.takedownQuest({ questId: 'q16', note: 'Penipuan' });
  admin.dismissReports({ questId: 'q18', note: '' });
  admin.kycDecision({ playerId: 'w13', approve: false, note: 'Usia' });
  admin.fraudAction({ flagId: 'f1', action: 'blokir', note: '' });
  admin.appealDecision({ flagId: 'f5', accept: false, note: '' });
  await api.readNotifs({ role: 'player', to: 'w1' });
  await api.readNotif({ id: 'n5' });
  demo.useDemoAccounts();
  same('loginPlayer → demo player', { playerId: 'w1', name: 'Dimas Pratama' }, await api.loginPlayer({ phone: '0812', code: '123456' }));
  demo.runAutoApprove();
  await api.logout();
  demo.restart();

  // Replay the exact actions on the mockup's reducer and compare.
  resetWorld();
  let m = mockup.store.seed();
  for (const a of log) m = mockup.store.reducer(m, a);
  const norm = (s) => {
    const strip = (arr) => arr.map(({ id, ...rest }) => rest);
    return { ...s, notifs: strip(s.notifs), adminLog: strip(s.adminLog), brandTx: strip(s.brandTx), reports: strip(s.reports), invites: strip(s.invites), withdrawals: strip(s.withdrawals) };
  };
  same('API flow replayed on the mockup reducer', norm(m), norm(st.getState()));
  const apiTypes = new Set(log.map((a) => a.type));
  return apiTypes.size;
}
const apiFail = failures;
const apiActions = await checkApi();
console.log(`api: ${apiActions} action types dispatched through XonApi/admin/demo, ${failures - apiFail} differences`);

const types = new Set(SCENARIO.filter((s) => s.type).map((s) => s.type));
console.log(`actions covered: ${types.size} → ${[...types].sort().join(', ')}`);
console.log(failures ? `\n✗ ${failures} of ${checks} comparisons differ` : `\n✓ all ${checks} comparisons match`);
process.exit(failures ? 1 : 0);
