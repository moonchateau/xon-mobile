/**
 * Rows ↔ @xon/shared domain objects, driven by the table definitions:
 * - timestamp columns hold `Date`s in the database and ISO strings in the domain;
 * - a NULL column becomes an absent key, except the fields the domain types
 *   declare as `T | null` (listed in KEEP_NULL), which stay `null`.
 * The round-trip test (test/roundtrip.test.ts) proves seed → DB → domain is lossless.
 */
import { getTableColumns, type InferInsertModel, type InferSelectModel, type Table } from 'drizzle-orm';

import * as s from './schema';

/** Domain fields typed `T | null` (always present, possibly null). */
const KEEP_NULL: Partial<Record<string, readonly string[]>> = {
  quests: ['mapPos', 'distanceKm'],
  participations: ['proof', 'checks', 'ai', 'review', 'brandRating', 'paidAt', 'autoApproveAt'],
};

const tableName = (t: Table) => (t as unknown as Record<symbol, string>)[Symbol.for('drizzle:Name')];

function timestampKeys(t: Table): Set<string> {
  return new Set(
    Object.entries(getTableColumns(t))
      .filter(([, c]) => c.columnType === 'PgTimestamp')
      .map(([k]) => k),
  );
}

/** A database row as the domain object (`T` = the @xon/shared type). */
export function fromRow<T>(table: Table, row: InferSelectModel<Table>, omit: readonly string[] = []): T {
  const keep = new Set(KEEP_NULL[tableName(table)] ?? []);
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(row as Record<string, unknown>)) {
    if (omit.includes(k)) continue;
    if (v === null) {
      if (keep.has(k)) out[k] = null;
      continue;
    }
    out[k] = v instanceof Date ? v.toISOString() : v;
  }
  return out as T;
}

/** A domain object as an insertable row (ISO strings → Date, absent → NULL). */
export function toRow<TTable extends Table>(table: TTable, obj: object, extra: Record<string, unknown> = {}): InferInsertModel<TTable> {
  const ts = timestampKeys(table);
  const cols = getTableColumns(table);
  const out: Record<string, unknown> = {};
  for (const k of Object.keys(cols)) {
    const v = k in extra ? extra[k] : (obj as Record<string, unknown>)[k];
    out[k] = v == null ? null : ts.has(k) ? new Date(v as string) : v;
  }
  const unknownKeys = Object.keys(obj).filter((k) => !(k in cols));
  if (unknownKeys.length) throw new Error(`${tableName(table)}: no column for ${unknownKeys.join(', ')}`);
  return out as InferInsertModel<TTable>;
}

export { s as tables };
