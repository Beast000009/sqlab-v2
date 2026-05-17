import type { FastifyInstance } from 'fastify';
import type { ContentBundle } from '../content-loader.js';

export function registerContent(app: FastifyInstance, content: ContentBundle): void {
  app.get('/api/tracks', async () => {
    return {
      tracks: content.tracks.map((t) => ({
        id: t.id,
        title: t.title,
        subtitle: t.subtitle,
        accent: t.accent,
        modules: t.modules.map((m) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          lessons: m.lessons,
          problems: m.problems,
        })),
      })),
    };
  });

  app.get<{ Params: { id: string } }>('/api/lessons/:id', async (req, reply) => {
    const lesson = content.lessons.get(req.params.id);
    if (!lesson) return reply.code(404).send({ error: 'Lesson not found' });
    return lesson;
  });
}
