import type { FastifyInstance } from 'fastify';
import type { CurriculumBundle } from '../curriculum-loader.js';

export function registerCurriculum(app: FastifyInstance, bundle: CurriculumBundle): void {
  app.get('/api/curriculum', async () => bundle);
}
