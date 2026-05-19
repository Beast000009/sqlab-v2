import { describe, it, expect } from 'vitest';
import { validateResult } from '../src/exec/declarative-validator';
import type { RunResult } from '../src/exec/runner';

function ok(columns: string[], rows: unknown[][]): RunResult {
  return { success: true, columns, rows, rowCount: rows.length, runtimeMs: 1 };
}

describe('validateResult', () => {
  it('fails when the query itself failed', () => {
    const r: RunResult = { success: false, columns: [], rows: [], rowCount: 0, runtimeMs: 0, error: 'syntax error' };
    const out = validateResult(r, { row_count: 1 });
    expect(out.passed).toBe(false);
    expect(out.reason).toBe('syntax error');
  });

  it('passes when there is no spec', () => {
    expect(validateResult(ok(['a'], [[1]]), null).passed).toBe(true);
    expect(validateResult(ok(['a'], [[1]]), undefined).passed).toBe(true);
  });

  it('enforces exact row_count', () => {
    expect(validateResult(ok(['a'], [[1], [2]]), { row_count: 2 }).passed).toBe(true);
    const bad = validateResult(ok(['a'], [[1]]), { row_count: 2 });
    expect(bad.passed).toBe(false);
    expect(bad.reason).toMatch(/Expected 2 rows, got 1/);
  });

  it('enforces row_count_min and row_count_max', () => {
    expect(validateResult(ok(['a'], [[1], [2], [3]]), { row_count_min: 2 }).passed).toBe(true);
    expect(validateResult(ok(['a'], [[1]]), { row_count_min: 2 }).passed).toBe(false);
    expect(validateResult(ok(['a'], [[1], [2], [3]]), { row_count_max: 2 }).passed).toBe(false);
  });

  it('matches required_columns case-insensitively', () => {
    expect(validateResult(ok(['Name', 'Salary'], [['x', 1]]), { required_columns: ['name', 'SALARY'] }).passed).toBe(true);
    const bad = validateResult(ok(['name'], [['x']]), { required_columns: ['salary'] });
    expect(bad.passed).toBe(false);
    expect(bad.reason).toMatch(/Missing column: salary/);
  });

  it('checks descending_numeric ordering', () => {
    expect(validateResult(ok(['salary'], [[100], [90], [90], [80]]), { descending_numeric: 'salary' }).passed).toBe(true);
    expect(validateResult(ok(['salary'], [[80], [90]]), { descending_numeric: 'salary' }).passed).toBe(false);
  });

  it('checks ascending_numeric ordering', () => {
    expect(validateResult(ok(['n'], [[1], [2], [2], [5]]), { ascending_numeric: 'n' }).passed).toBe(true);
    expect(validateResult(ok(['n'], [[5], [1]]), { ascending_numeric: 'n' }).passed).toBe(false);
  });
});
