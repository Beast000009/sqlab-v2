import type { FastifyInstance } from 'fastify';
import { runOnPlayground, resetPlayground } from '../exec/runner.js';
import { runOnPlaygroundMysql, resetPlaygroundMysql } from '../exec/runner-mysql.js';

type Dialect = 'postgres' | 'mysql';
function pickDialect(input: unknown): Dialect {
  return input === 'mysql' ? 'mysql' : 'postgres';
}

export function registerSandbox(app: FastifyInstance): void {
  app.post<{ Body: { sql?: string; dialect?: Dialect } }>('/api/sandbox/execute', async (req) => {
    const sql = (req.body?.sql ?? '').trim();
    if (!sql) return { success: false, error: 'Empty query', columns: [], rows: [], runtimeMs: 0 };
    const dialect = pickDialect(req.body?.dialect);
    return dialect === 'mysql' ? runOnPlaygroundMysql(sql) : runOnPlayground(sql);
  });

  app.post<{ Body: { dialect?: Dialect } }>('/api/sandbox/reset', async (req) => {
    const dialect = pickDialect(req.body?.dialect);
    if (dialect === 'mysql') await resetPlaygroundMysql();
    else await resetPlayground();
    return { ok: true, dialect };
  });
}
