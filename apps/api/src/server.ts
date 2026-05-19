import Fastify from 'fastify';
import cors from '@fastify/cors';
import rateLimit from '@fastify/rate-limit';
import { loadContent } from './content-loader.js';
import { loadCurriculum } from './curriculum-loader.js';
import { initSandbox, shutdownSandbox } from './exec/runner.js';
import { initMysqlSandbox, shutdownMysql } from './exec/runner-mysql.js';
import { registerHealth } from './routes/health.js';
import { registerSandbox } from './routes/sandbox.js';
import { registerProgress } from './routes/progress.js';
import { registerCurriculum } from './routes/curriculum.js';
import { registerExercises } from './routes/exercises.js';
import { registerCtf } from './routes/ctf.js';
import { registerExplain } from './routes/explain.js';

const PORT = Number(process.env.PORT ?? 4000);
// Default to loopback so the SQL-exec API is not LAN-exposed. Docker sets
// HOST=0.0.0.0 (container needs it); host-side exposure is then controlled by
// the published port binding in docker-compose.
const HOST = process.env.HOST ?? '127.0.0.1';
const CONTENT_DIR = process.env.CONTENT_DIR ?? '/content';

// Comma-separated allowlist; default to the local web app origins.
const CORS_ORIGINS = (process.env.CORS_ORIGIN ??
  'http://localhost:3000,http://127.0.0.1:3000')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const RATE_LIMIT_MAX = Number(process.env.RATE_LIMIT_MAX ?? 120);
const RATE_LIMIT_WINDOW = process.env.RATE_LIMIT_WINDOW ?? '1 minute';

async function main() {
  const app = Fastify({ logger: { level: 'info' } });
  await app.register(cors, { origin: CORS_ORIGINS });
  await app.register(rateLimit, {
    max: RATE_LIMIT_MAX,
    timeWindow: RATE_LIMIT_WINDOW,
  });

  const content = await loadContent(CONTENT_DIR);
  await initSandbox(content);
  app.log.info('[sandbox] postgres playground ready');
  try {
    await initMysqlSandbox();
    app.log.info('[sandbox] mysql playground ready');
  } catch (e: any) {
    app.log.warn({ err: e.message }, '[sandbox] mysql init failed — queries to dialect=mysql will error');
  }

  const bundle = await loadCurriculum(CONTENT_DIR);
  app.log.info(
    {
      exercises: Object.keys(bundle.exercises).length,
      challenges: bundle.challenges.length,
      injectionLabs: Object.keys(bundle.injectionLabs).length,
      theory: Object.keys(bundle.theoryContent).length,
      tracks: bundle.curriculum?.tracks?.length ?? 0,
    },
    '[curriculum] loaded',
  );

  registerHealth(app);
  registerCurriculum(app, bundle);
  registerExercises(app, bundle);
  registerCtf(app, bundle);
  registerExplain(app);
  registerSandbox(app);
  registerProgress(app);

  await app.listen({ port: PORT, host: HOST });
  app.log.info(`SQLab API listening on http://${HOST}:${PORT}`);
}

const shutdown = async () => {
  await shutdownSandbox();
  await shutdownMysql();
  process.exit(0);
};
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

main().catch((err) => {
  console.error('[fatal]', err);
  process.exit(1);
});
