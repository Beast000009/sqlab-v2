import type { FastifyInstance } from 'fastify';
import type { ContentBundle, Problem } from '../content-loader.js';
import { runForProblem, compareResult } from '../exec/runner.js';

function publicProblemShape(p: Problem, includeHidden = false) {
  return {
    id: p.id,
    title: p.title,
    difficulty: p.difficulty,
    topics: p.topics,
    estimatedMinutes: p.estimatedMinutes,
    descriptionHtml: p.descriptionHtml,
    hintsMd: p.hintsMd,
    editorialHtml: p.editorialHtml,
    tests: p.tests
      .filter((t) => t.visible || includeHidden)
      .map((t) => ({ name: t.name, visible: t.visible, expected: t.expected })),
    sampleStarter: '-- Write your SQL here',
  };
}

export function registerProblems(app: FastifyInstance, content: ContentBundle): void {
  app.get('/api/problems', async () => ({
    problems: [...content.problems.values()].map((p) => ({
      id: p.id,
      title: p.title,
      difficulty: p.difficulty,
      topics: p.topics,
      estimatedMinutes: p.estimatedMinutes,
    })),
  }));

  app.get<{ Params: { id: string } }>('/api/problems/:id', async (req, reply) => {
    const p = content.problems.get(req.params.id);
    if (!p) return reply.code(404).send({ error: 'Problem not found' });
    return publicProblemShape(p);
  });

  app.post<{ Params: { id: string }; Body: { sql?: string } }>(
    '/api/problems/:id/run',
    async (req, reply) => {
      const p = content.problems.get(req.params.id);
      if (!p) return reply.code(404).send({ error: 'Problem not found' });
      const sql = (req.body?.sql ?? '').trim();
      if (!sql) return { success: false, error: 'Empty query', columns: [], rows: [], runtimeMs: 0 };
      const result = await runForProblem(p, sql);
      return result;
    },
  );

  app.post<{ Params: { id: string }; Body: { sql?: string } }>(
    '/api/problems/:id/submit',
    async (req, reply) => {
      const p = content.problems.get(req.params.id);
      if (!p) return reply.code(404).send({ error: 'Problem not found' });
      const sql = (req.body?.sql ?? '').trim();
      if (!sql) return { status: 'wrong', tests: [], runtimeMs: 0 };

      const result = await runForProblem(p, sql);
      if (!result.success) {
        return {
          status: 'runtime_error',
          tests: [],
          runtimeMs: result.runtimeMs,
          error: result.error,
        };
      }

      const testResults = p.tests.map((t) => {
        const cmp = compareResult(result, t);
        return {
          name: t.name,
          visible: t.visible,
          passed: cmp.passed,
          reason: cmp.passed ? undefined : cmp.reason,
        };
      });

      const passedAll = testResults.every((t) => t.passed);
      return {
        status: passedAll ? 'accepted' : 'wrong',
        tests: testResults,
        runtimeMs: result.runtimeMs,
        rowsReturned: result.rowCount,
        sample: { columns: result.columns, rows: result.rows.slice(0, 50) },
      };
    },
  );
}
