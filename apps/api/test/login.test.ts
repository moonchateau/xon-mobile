/** Logging in: one-time codes, email + authenticator, sessions, limits. */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { seed } from '@xon/shared/reducer';

import { readState, writeState } from '../src/db/state';
import { credentials, otpCodes, sessions } from '../src/db/schema';
import { createCredential, DEMO_TOTP_SECRET, DEV_2FA_CODE } from '../src/login/credentials';
import { hashSecret, matchTotp, newTotpSecret, totpCode, totpStep, verifySecret } from '../src/login/crypto';
import { createDemoLogins, DEMO_ADMIN_EMAIL, DEMO_BRAND_EMAIL, DEMO_PASSWORD } from '../src/login/demo';
import { normalisePhone } from '../src/login/otp';
import { buildServer } from '../src/server';
import { createTestDb } from './helpers';

const START = new Date('2026-12-13T03:30:00.000Z');
const SECOND = 1000;
const DAY = 24 * 3600 * SECOND;
const DIMAS = '0812 3456 7890'; // w1
const NEW_NUMBER = '081299990000';

const BRAND_EMAIL = 'ops@kopisenja.id';
const ADMIN_EMAIL = 'rina@xon.id';
const PASSWORD = 'kata-sandi-asli';
const SECRET = newTotpSecret();

describe('crypto', () => {
  it('makes the codes authenticator apps make (RFC 6238 test vectors)', () => {
    const secret = 'GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ'; // "12345678901234567890"
    const vectors = { 59: '287082', 1111111109: '081804', 1111111111: '050471', 1234567890: '005924', 2000000000: '279037', 20000000000: '353130' };
    for (const [seconds, code] of Object.entries(vectors)) expect(totpCode(secret, totpStep(Number(seconds) * SECOND)), seconds).toBe(code);
  });
  it('accepts a code one step early or late, not two', () => {
    const secret = newTotpSecret();
    expect([-2, -1, 0, 1, 2].map((d) => matchTotp(secret, totpCode(secret, totpStep() + d)) !== null)).toEqual([false, true, true, true, false]);
  });
  it('hashes passwords with a salt', async () => {
    const [a, b] = await Promise.all([hashSecret('rahasia123'), hashSecret('rahasia123')]);
    expect(a).not.toBe(b);
    expect(a).not.toContain('rahasia123');
    expect(await verifySecret('rahasia123', a)).toBe(true);
    expect(await verifySecret('rahasia124', a)).toBe(false);
  });
  it('reads phone numbers however they are written', () => {
    for (const s of ['0812-3456-7890', '+62 812 3456 7890', '6281234567890', '812 3456 7890', '+62 0812 3456 7890']) expect(normalisePhone(s), s).toBe('081234567890');
    for (const s of ['', '12345', '021 555 1234', '0812', '08123456789012345']) expect(normalisePhone(s), s).toBeNull();
  });
});

describe('login', () => {
  let t: Awaited<ReturnType<typeof createTestDb>>;
  let app: Awaited<ReturnType<typeof buildServer>>; // not in development mode, with a fake SMS provider
  let dev: typeof app;
  const inbox: { phone: string; message: string }[] = [];

  beforeAll(async () => {
    t = await createTestDb();
    vi.useFakeTimers({ toFake: ['Date'], now: START });
    app = await buildServer({ db: t.db, sms: async (phone, message) => void inbox.push({ phone, message }) });
    dev = await buildServer({ db: t.db, dev: true });
  });
  afterAll(async () => {
    vi.useRealTimers();
    await app.close();
    await dev.close();
    await t.close();
  });
  beforeEach(async () => {
    vi.setSystemTime(START);
    inbox.length = 0;
    const { auth: _auth, ...data } = seed();
    await writeState(t.db, data);
    await createCredential(t.db, { role: 'brand', brandId: 'b1', name: 'Kopi Senja', email: BRAND_EMAIL, password: PASSWORD, totpSecret: SECRET });
    await createCredential(t.db, { role: 'admin', name: 'Admin Rina', email: ADMIN_EMAIL, password: PASSWORD, totpSecret: SECRET });
  });

  const wait = (ms: number) => void vi.setSystemTime(Date.now() + ms);
  const post = (url: string, payload?: object, token?: string, server = app) =>
    server.inject({ method: 'POST', url: `/v1${url}`, payload, headers: token ? { authorization: `Bearer ${token}` } : {} });
  const me = async (token: string) => {
    const res = await app.inject({ url: '/v1/auth/me', headers: { authorization: `Bearer ${token}` } });
    return res.statusCode === 200 ? res.json<object>() : res.statusCode;
  };
  const outcome = (res: Awaited<ReturnType<typeof post>>) => `${res.statusCode} ${res.json<{ error?: { code: string } }>().error?.code ?? 'ok'}`;
  /** Ask for a code and read it from the text message. */
  const codeFor = async (phone: string) => {
    const res = await post('/auth/otp', { phone });
    expect(res.statusCode, res.body).toBe(200);
    expect(res.body).not.toContain('devCode');
    return { otpId: res.json<{ otpId: string }>().otpId, code: /^\d{6}/.exec(inbox.at(-1)!.message)![0] };
  };
  const wrong = (code: string) => (code === '111111' ? '222222' : '111111');
  const guess = (otp: { otpId: string; code: string }) => ({ ...otp, code: wrong(otp.code) });

  describe('player', () => {
    it('logs in with a code sent to the phone', async () => {
      const otp = await codeFor(DIMAS);
      expect(inbox).toHaveLength(1);
      expect(inbox[0].phone).toBe('081234567890');
      const res = await post('/auth/player/login', otp);
      expect(res.json()).toMatchObject({ playerId: 'w1' });
      const { token } = res.json<{ token: string }>();
      expect(await me(token)).toEqual({ role: 'player', playerId: 'w1' });
      expect((await post('/quests/q17/take', undefined, token)).statusCode).toBe(201);
      expect(outcome(await post('/auth/player/login', otp))).toBe('409 code_expired'); // works once
    });

    it('registers with the same code after finding out the number is new', async () => {
      const otp = await codeFor(NEW_NUMBER);
      expect(outcome(await post('/auth/player/login', otp))).toBe('409 not_registered');
      const res = await post('/auth/player/register', { ...otp, name: 'Rani' });
      expect(res.statusCode).toBe(201);
      const { token, playerId } = res.json<{ token: string; playerId: string }>();
      expect(await me(token)).toEqual({ role: 'player', playerId });
      expect((await readState(t.db)).players[playerId]).toMatchObject({ name: 'Rani', phone: NEW_NUMBER, kyc: { status: 'belum' } });
    });

    it('has one account per number', async () => {
      const before = Object.keys((await readState(t.db)).players).length;
      expect(outcome(await post('/auth/player/register', { ...(await codeFor(DIMAS)), name: 'Kembaran' }))).toBe('409 phone_taken');
      expect(Object.keys((await readState(t.db)).players)).toHaveLength(before);
    });

    it('refuses wrong, old and over-guessed codes', async () => {
      const otp = await codeFor(DIMAS);
      for (let i = 4; i >= 0; i--) {
        const res = await post('/auth/player/login', guess(otp));
        expect(res.json()).toMatchObject({ error: { code: 'wrong_code', details: { attemptsLeft: i } } });
      }
      expect(outcome(await post('/auth/player/login', otp))).toBe('409 code_expired'); // even the right one

      wait(45 * SECOND);
      const second = await codeFor(DIMAS);
      wait(5 * 60 * SECOND + 1);
      expect(outcome(await post('/auth/player/login', second))).toBe('409 code_expired');
      expect(outcome(await post('/auth/player/login', { ...second, otpId: 'otp_x' }))).toBe('409 code_expired');
    });

    it("can't outguess the limit with simultaneous requests", async () => {
      const otp = await codeFor(DIMAS);
      const results = await Promise.all(Array.from({ length: 12 }, () => post('/auth/player/login', guess(otp))));
      expect(results.map(outcome).filter((o) => o === '409 wrong_code')).toHaveLength(5);
    });

    it('limits how many messages a number gets', async () => {
      await codeFor(DIMAS);
      const tooSoon = await post('/auth/otp', { phone: DIMAS });
      expect(outcome(tooSoon)).toBe('429 too_many');
      expect(tooSoon.headers['retry-after']).toBe('45');
      for (let i = 0; i < 4; i++) {
        wait(45 * SECOND);
        await codeFor(DIMAS);
      }
      wait(45 * SECOND);
      expect(outcome(await post('/auth/otp', { phone: DIMAS }))).toBe('429 too_many');
      expect(inbox).toHaveLength(5);
      wait(3600 * SECOND);
      await codeFor(DIMAS);
    });

    it("can't be locked out by somebody else guessing or asking for codes", async () => {
      const mine = await codeFor(DIMAS);
      const from = (remoteAddress: string, url: string, payload: object) => app.inject({ method: 'POST', url: `/v1${url}`, payload, remoteAddress });
      const theirs = (await from('10.0.0.9', '/auth/otp', { phone: DIMAS })).json<{ otpId: string }>();
      for (let i = 0; i < 6; i++) await from('10.0.0.9', '/auth/player/login', { otpId: theirs.otpId, code: wrong(mine.code) });
      for (let i = 0; i < 10; i++) {
        wait(5 * SECOND);
        await from('10.0.0.9', '/auth/otp', { phone: DIMAS });
      }
      expect(outcome(await post('/auth/player/login', mine))).toBe('200 ok');
      await codeFor(DIMAS);
    });

    it('limits guesses per address across all numbers', async () => {
      const tries = await Promise.all(Array.from({ length: 61 }, (_, i) => post('/auth/player/login', { otpId: `otp_${i}`, code: '123456' })));
      expect(tries.map(outcome).filter((o) => o === '429 too_many')).toHaveLength(1);
    });

    it('stores no readable codes or tokens', async () => {
      const otp = await codeFor(DIMAS);
      expect((await t.db.select().from(otpCodes))[0].codeHash).not.toContain(otp.code);
      const { token } = (await post('/auth/player/login', otp)).json<{ token: string }>();
      expect(JSON.stringify(await t.db.select().from(sessions))).not.toContain(token);
    });

    it('needs an SMS provider outside development mode', async () => {
      const bare = await buildServer({ db: t.db });
      expect(outcome(await post('/auth/otp', { phone: DIMAS }, undefined, bare))).toBe('503 sms_unavailable');
      await bare.close();
      expect((await post('/auth/otp', { phone: DIMAS }, undefined, dev)).json()).toMatchObject({ devCode: expect.stringMatching(/^\d{6}$/) as string });
    });
  });

  describe('brand and admin', () => {
    const login = { email: BRAND_EMAIL, password: PASSWORD };
    const code = () => totpCode(SECRET);

    it('log in with password and authenticator code', async () => {
      const brand = await post('/auth/brand/login', { ...login, email: ' OPS@KopiSenja.id '.trim(), code: code() });
      expect(brand.json()).toMatchObject({ brandId: 'b1' });
      expect(await me(brand.json<{ token: string }>().token)).toEqual({ role: 'brand', brandId: 'b1' });

      const admin = await post('/auth/admin/login', { ...login, email: ADMIN_EMAIL, code: code() });
      const { token } = admin.json<{ token: string }>();
      expect(await me(token)).toEqual({ role: 'admin', name: 'Admin Rina' });
    });

    it("puts the admin's own name in the log", async () => {
      await t.db.update(credentials).set({ name: 'Admin Budi' });
      const { token } = (await post('/auth/admin/login', { ...login, email: ADMIN_EMAIL, code: code() })).json<{ token: string }>();
      expect((await post('/admin/quests/q16/takedown', { note: 'Penipuan' }, token)).statusCode).toBe(204);
      expect((await readState(t.db)).adminLog.find((e) => e.action === 'Quest di-takedown' && e.note === 'Penipuan')?.by).toBe('Admin Budi');
    });

    it("can't use each other's door", async () => {
      expect(outcome(await post('/auth/admin/login', { ...login, code: code() }))).toBe('409 wrong_credentials');
      expect(outcome(await post('/auth/brand/login', { ...login, email: ADMIN_EMAIL, code: code() }))).toBe('409 wrong_credentials');
    });

    it('refuses the same way for a wrong password and an unknown email', async () => {
      const a = await post('/auth/brand/login', { ...login, password: 'salah123', code: code() });
      const b = await post('/auth/brand/login', { ...login, email: 'tidak@ada.id', code: code() });
      expect(outcome(a)).toBe('409 wrong_credentials');
      expect(a.body).toBe(b.body);
    });

    it('takes each authenticator code once', async () => {
      const c = code();
      const results = await Promise.all([1, 2, 3].map(() => post('/auth/brand/login', { ...login, code: c })));
      expect(results.map(outcome).sort()).toEqual(['200 ok', '409 wrong_code', '409 wrong_code']);
      wait(30 * SECOND);
      expect(outcome(await post('/auth/brand/login', { ...login, code: code() }))).toBe('200 ok');
    });

    it('accepts the development code only in development mode', async () => {
      expect(outcome(await post('/auth/brand/login', { ...login, code: DEV_2FA_CODE }))).toBe('409 wrong_code');
      expect(outcome(await post('/auth/brand/login', { ...login, code: DEV_2FA_CODE }, undefined, dev))).toBe('200 ok');
    });

    it('has demo logins only in development mode', async () => {
      await t.db.delete(credentials);
      await createDemoLogins(t.db);
      const demo = { email: DEMO_ADMIN_EMAIL, password: DEMO_PASSWORD, code: totpCode(DEMO_TOTP_SECRET) };
      expect(outcome(await post('/auth/admin/login', demo))).toBe('409 wrong_credentials');
      expect(outcome(await post('/auth/admin/login', demo, undefined, dev))).toBe('200 ok');
      expect(outcome(await post('/auth/brand/login', { ...demo, email: DEMO_BRAND_EMAIL, code: DEV_2FA_CODE }, undefined, dev))).toBe('200 ok');
    });

    it('locks an email for a while after ten wrong attempts', async () => {
      for (let i = 0; i < 10; i++) expect(outcome(await post('/auth/brand/login', { ...login, password: `salah${i}`, code: code() }))).toBe('409 wrong_credentials');
      expect(outcome(await post('/auth/brand/login', { ...login, code: code() }))).toBe('429 too_many');
      wait(15 * 60 * SECOND);
      expect(outcome(await post('/auth/brand/login', { ...login, code: code() }))).toBe('200 ok');
    });

    const registration = async (email = 'joko@rotibakar.id') => {
      const { secret, url } = (await post('/auth/brand/2fa-setup', { email })).json<{ secret: string; url: string }>();
      expect(url).toContain(`secret=${secret}`);
      return {
        name: 'Roti Bakar Mas Joko',
        industry: 'UMKM · Makanan',
        city: 'Depok',
        email,
        phone: '0812 1111 2222',
        color: '#7C3AED',
        password: 'kata-sandi-joko',
        totp: { secret, code: totpCode(secret) },
        kyb: {
          docs: { nib: true, npwp: true, akta: true },
          pic: { name: 'Joko Susilo', kyc: true },
          agency: false,
          letterOfAuthority: false,
          ownership: { method: 'instagram', value: '@rotibakar', verified: true },
        },
      };
    };

    it('register a brand, then log in with it', async () => {
      const body = await registration();
      const res = await post('/auth/brand/register', body);
      expect(res.statusCode, res.body).toBe(201);
      const { token, brandId } = res.json<{ token: string; brandId: string }>();
      expect(await me(token)).toEqual({ role: 'brand', brandId });
      // Checks nobody did yet don't count just because the request says so
      const brand = (await readState(t.db)).brands[brandId];
      expect(brand).toMatchObject({ twoFA: true, kyb: { status: 'diproses', pic: { kyc: false }, ownership: { verified: false } } });
      expect(JSON.stringify(brand)).not.toContain(body.password);
      wait(30 * SECOND);
      expect(outcome(await post('/auth/brand/login', { email: body.email, password: body.password, code: totpCode(body.totp.secret) }))).toBe('200 ok');
    });

    it('checks the authenticator halfway; the code still counts when the form is sent later', async () => {
      const body = await registration('pelan@rotibakar.id');
      expect((await post('/auth/brand/2fa-check', body.totp)).statusCode).toBe(204);
      expect(outcome(await post('/auth/brand/2fa-check', { ...body.totp, code: wrong(body.totp.code) }))).toBe('409 wrong_code');
      wait(30 * 60 * SECOND);
      expect(outcome(await post('/auth/brand/2fa-check', body.totp))).toBe('409 wrong_code');
      expect(outcome(await post('/auth/brand/register', body))).toBe('201 ok');
      const late = await registration('terlambat@rotibakar.id');
      wait(62 * 60 * SECOND);
      expect(outcome(await post('/auth/brand/register', late))).toBe('409 wrong_code');
    });

    it('refuses a wrong authenticator code or a used email, leaving nothing behind', async () => {
      const before = await readState(t.db);
      const body = await registration();
      expect(outcome(await post('/auth/brand/register', { ...body, totp: { ...body.totp, code: wrong(body.totp.code) } }))).toBe('409 wrong_code');
      expect(outcome(await post('/auth/brand/register', await registration('OPS@kopisenja.id')))).toBe('409 email_taken');
      // Two at once get past the first check; the database still lets one through
      const both = await Promise.all([post('/auth/brand/register', body), post('/auth/brand/register', body)]);
      expect(both.map(outcome).sort()).toEqual(['201 ok', '409 email_taken']);
      expect(Object.keys((await readState(t.db)).brands)).toHaveLength(Object.keys(before.brands).length + 1);
    });
  });

  describe('sessions', () => {
    const playerToken = async () => (await post('/auth/player/login', await codeFor(DIMAS))).json<{ token: string }>().token;

    it('end when logging out, one device at a time', async () => {
      const phone = await playerToken();
      wait(45 * SECOND);
      const tablet = await playerToken();
      expect((await post('/auth/logout', undefined, phone)).statusCode).toBe(204);
      expect(await me(phone)).toBe(401);
      expect(await me(tablet)).toEqual({ role: 'player', playerId: 'w1' });
    });

    it('last as long as they are used', async () => {
      const token = await playerToken();
      wait(60 * DAY);
      expect(await me(token)).toMatchObject({ playerId: 'w1' });
      wait(60 * DAY);
      expect(await me(token)).toMatchObject({ playerId: 'w1' });
      wait(90 * DAY);
      expect(await me(token)).toBe(401);
    });

    it('are short for admins', async () => {
      const { token } = (await post('/auth/admin/login', { email: ADMIN_EMAIL, password: PASSWORD, code: totpCode(SECRET) })).json<{ token: string }>();
      wait(13 * 3600 * SECOND);
      expect(await me(token)).toBe(401);
    });

    it('end after a week for admins even when used all the time', async () => {
      const { token } = (await post('/auth/admin/login', { email: ADMIN_EMAIL, password: PASSWORD, code: totpCode(SECRET) })).json<{ token: string }>();
      let hours = 0;
      for (; hours < 400 && (await me(token)) !== 401; hours += 6) wait(6 * 3600 * SECOND);
      expect(hours).toBe(7 * 24);
    });

    it("can't be made up, and a bad one isn't treated as anonymous", async () => {
      expect(await me('abc')).toBe(401);
      const res = await app.inject({ url: '/v1/quests', headers: { authorization: 'Bearer abc' } });
      expect(outcome(res)).toBe('401 session_expired');
    });
  });
});
