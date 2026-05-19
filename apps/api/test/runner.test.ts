import { describe, it, expect } from 'vitest';
import { compareResult } from '../src/exec/runner';
import type { RunResult } from '../src/exec/runner';
import type { TestCase } from '../src/content-loader';

function res(columns: string[], rows: unknown[][]): RunResult {
  return { success: true, columns, rows, rowCount: rows.length, runtimeMs: 1 };
}
function tc(columns: string[], rows: unknown[][], orderSensitive?: boolean): TestCase {
  return { name: 't', visible: true, expected: { columns, rows, orderSensitive } };
}

describe('compareResult', () => {
  it('fails through when the query errored', () => {
    const r: RunResult = { success: false, columns: [], rows: [], rowCount: 0, runtimeMs: 0, error: 'boom' };
    const out = compareResult(r, tc(['a'], [[1]]));
    expect(out.passed).toBe(false);
    expect(out.reason).toBe('boom');
  });

  it('detects column mismatch', () => {
    const out = compareResult(res(['a', 'b'], [[1, 2]]), tc(['a', 'c'], [[1, 2]]));
    expect(out.passed).toBe(false);
    expect(out.reason).toMatch(/Column mismatch/);
  });

  it('detects row-count mismatch', () => {
    const out = compareResult(res(['a'], [[1]]), tc(['a'], [[1], [2]]));
    expect(out.passed).toBe(false);
    expect(out.reason).toMatch(/Row count/);
  });

  it('passes an order-sensitive exact match', () => {
    expect(compareResult(res(['a'], [[1], [2]]), tc(['a'], [[1], [2]])).passed).toBe(true);
  });

  it('fails order-sensitive when order differs', () => {
    expect(compareResult(res(['a'], [[2], [1]]), tc(['a'], [[1], [2]])).passed).toBe(false);
  });

  it('passes order-insensitive when only order differs', () => {
    expect(compareResult(res(['a'], [[2], [1]]), tc(['a'], [[1], [2]], false)).passed).toBe(true);
  });

  it('normalizes Date values to YYYY-MM-DD', () => {
    const d = new Date('2024-01-10T00:00:00Z');
    expect(compareResult(res(['d'], [[d]]), tc(['d'], [['2024-01-10']])).passed).toBe(true);
  });

  // Documents known gap (#LOW): pg returns NUMERIC as a string ('95000.00'),
  // expected fixtures use numbers (95000). compareResult does NOT reconcile
  // these, so a numerically-correct answer is graded wrong. When normalization
  // is fixed this test will start passing — flip it to a normal expect() then.
  it.fails('should treat pg NUMERIC-as-string equal to numeric expected', () => {
    expect(compareResult(res(['salary'], [['95000.00']]), tc(['salary'], [[95000]])).passed).toBe(true);
  });
});
