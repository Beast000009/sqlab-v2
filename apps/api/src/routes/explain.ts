import type { FastifyInstance } from 'fastify';
import { runOnPlayground } from '../exec/runner.js';
import { explainMysql } from '../exec/runner-mysql.js';

type Dialect = 'postgres' | 'mysql';

export function registerExplain(app: FastifyInstance): void {
  app.post<{ Body: { sql?: string; analyze?: boolean; dialect?: Dialect } }>(
    '/api/explain',
    async (req) => {
      const sql = (req.body?.sql ?? '').trim();
      const analyze = !!req.body?.analyze;
      const dialect: Dialect = req.body?.dialect === 'mysql' ? 'mysql' : 'postgres';
      if (!sql) return { success: false, error: 'Empty query', plan: '' };

      if (dialect === 'mysql') {
        return explainMysql(sql, analyze);
      }
      const prefix = analyze ? 'EXPLAIN (ANALYZE, FORMAT TEXT) ' : 'EXPLAIN (FORMAT TEXT) ';
      const result = await runOnPlayground(prefix + sql);
      if (!result.success) return { success: false, error: result.error, plan: '' };
      const lines = result.rows.map((r) => String(r[0]));
      return { success: true, plan: lines.join('\n'), runtimeMs: result.runtimeMs };
    },
  );
}
