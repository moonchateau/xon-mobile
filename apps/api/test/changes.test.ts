/** The rules that deliberately differ from the mockup (packages/shared/src/changes.ts). */
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { labelSisaHari } from '@xon/shared/format';
import { reducer, seed } from '@xon/shared/reducer';
import { selectBrandFinance, selectQuestHelpers } from '@xon/shared/selectors';
import type { AppState, Quest } from '@xon/shared/types';

const balance = (s: AppState) => selectBrandFinance(s, 'b1').balance;
const quest = (s: AppState, id: string) => s.quests.find((q) => q.id === id)!;

describe('rules changed since the mockup', () => {
  let s: AppState;
  beforeAll(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-13T03:30:00.000Z') }));
  afterAll(() => void vi.useRealTimers());
  beforeEach(() => void (s = seed()));

  describe('escrow of work that fails for good (q1: 8 slots of 150.000, 6 taken)', () => {
    it('comes back when a player cancels after the quest closed', () => {
      s = reducer(s, { type: 'CLOSE_QUEST', questId: 'q1' });
      const before = balance(s);
      expect(balance(reducer(s, { type: 'CANCEL_PARTICIPATION', pid: 'p1' }))).toBe(before + 150_000);
    });
    it('comes back when the brand wins a dispute after the quest closed, not when the player does', () => {
      s = reducer(s, { type: 'CLOSE_QUEST', questId: 'q1' });
      const before = balance(s);
      expect(balance(reducer(s, { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'brand', note: 'x' }))).toBe(before + 150_000);
      expect(balance(reducer(s, { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'player', note: 'x' }))).toBe(before);
    });
    it('is refunded once, at closing, when it failed while the quest was live', () => {
      const before = balance(s);
      s = reducer(s, { type: 'CANCEL_PARTICIPATION', pid: 'p1' });
      s = reducer(s, { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'brand', note: 'x' });
      expect(balance(s)).toBe(before);
      const taken = s.participations.filter((p) => p.questId === 'q1').length;
      expect(balance(reducer(s, { type: 'CLOSE_QUEST', questId: 'q1' }))).toBe(before + (8 - taken + 1) * 150_000);
    });
    it('adds up: every rupiah of escrow ends up with a player or back with the brand', () => {
      const escrow = 8 * 150_000;
      const before = balance(s);
      s = reducer(s, { type: 'CLOSE_QUEST', questId: 'q1' });
      s = reducer(s, { type: 'RESOLVE_DISPUTE', disputeId: 'd1', winner: 'brand', note: 'x' });
      for (const p of s.participations.filter((x) => x.questId === 'q1')) {
        if (p.status === 'berjalan') s = reducer(s, { type: 'CANCEL_PARTICIPATION', pid: p.id });
        if (p.status === 'ditinjau') s = reducer(s, { type: 'APPROVE_WORK', pid: p.id, rating: 5, comment: '' });
      }
      const paid = s.participations.filter((p) => p.questId === 'q1' && p.status === 'selesai').length * 150_000;
      expect(balance(s) - before + paid).toBe(escrow);
    });
  });

  describe('who can take a quest', () => {
    const canTake = (change: Partial<Quest>, invited = false) => {
      const q = { ...quest(s, 'q17'), ...change };
      const invites = invited ? [{ id: 'i1', questId: 'q17', playerId: 'w1', brandId: 'b1', status: 'terkirim' as const, date: '' }] : [];
      return selectQuestHelpers({ ...s, quests: [q], invites }).canTake(q);
    };
    it('not after the last day, but still on it', () => {
      expect(canTake({ endDate: '2026-12-13T00:00:00.000Z' }).ok).toBe(true);
      expect(canTake({ endDate: '2026-12-12T02:00:00.000Z' })).toMatchObject({ reason: 'expired' });
      expect(labelSisaHari('2026-12-13T00:00:00.000Z')).toBe('Hari ini');
      expect(labelSisaHari('2026-12-12T02:00:00.000Z')).toBe('Berakhir');
      expect(labelSisaHari('2026-12-14T16:00:00.000Z')).toBe('Besok');
      expect(labelSisaHari('2026-12-16T02:00:00.000Z')).toBe('3 hari lagi');
    });
    it("only players matching the brand's filter, or invited ones", () => {
      const w1 = s.players.w1;
      expect(canTake({ playerFilter: { city: '', minRating: 0 } }).ok).toBe(true);
      expect(canTake({ playerFilter: { city: w1.city, minRating: w1.rating } }).ok).toBe(true);
      expect(canTake({ playerFilter: { city: 'Bandung', minRating: 0 } })).toMatchObject({ reason: 'filter', label: 'Khusus player di Bandung' });
      expect(canTake({ playerFilter: { city: '', minRating: w1.rating + 0.05 } })).toMatchObject({ reason: 'filter' });
      expect(canTake({ playerFilter: { city: 'Bandung', minRating: 5 } }, true).ok).toBe(true);
    });
  });
});
