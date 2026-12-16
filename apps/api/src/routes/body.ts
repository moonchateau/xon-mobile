/** Request-body pieces used by several routes. Unknown keys are dropped. */
import { z } from 'zod';

import type { KategoriId } from '@xon/shared/types';

export const IdParams = z.object({ id: z.string().min(1) });
export const PidParams = z.object({ pid: z.string().min(1) });

export const text = (max: number) => z.string().trim().max(max);
export const iso = z.iso.datetime({ offset: true }).transform((s) => new Date(s).toISOString());
/** Whole rupiah; the cap keeps sums far inside JavaScript's exact integers. */
export const rupiahAmount = z.number().int().positive().max(10_000_000_000);
export const category = z.enum(['konten', 'ulasan', 'survei', 'event', 'mystery', 'desain', 'data'] as const satisfies readonly KategoriId[]);
export const rating = z.number().int().min(1).max(5);
export const note = text(500);
