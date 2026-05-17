import type { FastifyInstance } from 'fastify';
import type { CurriculumBundle } from '../curriculum-loader.js';
import { runOnPlayground } from '../exec/runner.js';
import { runOnPlaygroundMysql } from '../exec/runner-mysql.js';
import { validateResult, rowsAsObjects } from '../exec/declarative-validator.js';

export function registerExercises(app: FastifyInstance, bundle: CurriculumBundle): void {
  app.post<{ Params: { id: string }; Body: { sql?: string } }>(
    '/api/exercises/:id/submit',
    async (req, reply) => {
      const id = req.params.id;
      const sql = (req.body?.sql ?? '').trim();
      const ex = bundle.exercises[id] || bundle.challenges.find((c) => c.id === id);
      if (!ex) return reply.code(404).send({ error: 'Exercise not found' });
      if (!sql) {
        return { success: false, validated: false, error: 'Empty query', rows: [], columns: [], runtimeMs: 0 };
      }
      const dialect = ex.dialect === 'mysql' ? 'mysql' : 'postgres';
      const result = dialect === 'mysql' ? await runOnPlaygroundMysql(sql) : await runOnPlayground(sql);
      const outcome = validateResult(result, ex.validate);
      return {
        success: result.success,
        validated: outcome.passed,
        reason: outcome.reason,
        dialect,
        columns: result.columns,
        rows: rowsAsObjects(result),
        rowCount: result.rowCount,
        runtimeMs: result.runtimeMs,
        error: result.error,
      };
    },
  );
}
