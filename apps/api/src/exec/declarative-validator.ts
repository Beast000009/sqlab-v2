// Mirrors the makeValidator() in apps/web/static/app-data.js, but runs on the API.
// Keeps the original UI's validate(r) contract.

import type { RunResult } from './runner.js';

export interface ValidatorSpec {
  row_count?: number;
  row_count_min?: number;
  row_count_max?: number;
  required_columns?: string[];
  descending_numeric?: string;
  ascending_numeric?: string;
}

export interface ValidatorOutcome {
  passed: boolean;
  reason?: string;
  result: RunResult;
}

function rowAsObject(row: unknown[], columns: string[]): Record<string, unknown> {
  const o: Record<string, unknown> = {};
  columns.forEach((c, i) => { o[c] = row[i]; });
  return o;
}

export function validateResult(result: RunResult, spec: ValidatorSpec | null | undefined): ValidatorOutcome {
  if (!result.success) {
    return { passed: false, reason: result.error ?? 'Query failed', result };
  }
  if (!spec) return { passed: true, result };

  const n = result.rows.length;
  if (spec.row_count != null && n !== spec.row_count) {
    return { passed: false, reason: `Expected ${spec.row_count} rows, got ${n}.`, result };
  }
  if (spec.row_count_min != null && n < spec.row_count_min) {
    return { passed: false, reason: `Expected at least ${spec.row_count_min} rows, got ${n}.`, result };
  }
  if (spec.row_count_max != null && n > spec.row_count_max) {
    return { passed: false, reason: `Expected at most ${spec.row_count_max} rows, got ${n}.`, result };
  }

  const lowerCols = new Set(result.columns.map(c => c.toLowerCase()));
  if (spec.required_columns) {
    for (const c of spec.required_columns) {
      if (!lowerCols.has(c.toLowerCase())) {
        return { passed: false, reason: `Missing column: ${c}.`, result };
      }
    }
  }

  if (spec.descending_numeric) {
    const col = spec.descending_numeric;
    const idx = result.columns.findIndex(c => c.toLowerCase() === col.toLowerCase());
    if (idx >= 0) {
      const vals = result.rows.map(r => Number(r[idx]));
      for (let i = 1; i < vals.length; i++) {
        if (vals[i-1] < vals[i]) {
          return { passed: false, reason: `Column ${col} is not descending.`, result };
        }
      }
    }
  }

  if (spec.ascending_numeric) {
    const col = spec.ascending_numeric;
    const idx = result.columns.findIndex(c => c.toLowerCase() === col.toLowerCase());
    if (idx >= 0) {
      const vals = result.rows.map(r => Number(r[idx]));
      for (let i = 1; i < vals.length; i++) {
        if (vals[i-1] > vals[i]) {
          return { passed: false, reason: `Column ${col} is not ascending.`, result };
        }
      }
    }
  }

  return { passed: true, result };
}

export function rowsAsObjects(result: RunResult): Record<string, unknown>[] {
  return result.rows.map(r => rowAsObject(r, result.columns));
}
