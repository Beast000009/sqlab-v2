import type { FastifyInstance } from 'fastify';
import { promises as fs } from 'fs';
import path from 'path';

const DATA_DIR = process.env.DATA_DIR ?? '/data';
const PROGRESS_FILE = path.join(DATA_DIR, 'progress.json');

const DEFAULT = {
  version: 1,
  createdAt: new Date().toISOString(),
  problems: {},
  preferences: { theme: 'dark', dialect: 'postgres' },
};

async function readProgress() {
  try {
    const raw = await fs.readFile(PROGRESS_FILE, 'utf-8');
    return JSON.parse(raw);
  } catch {
    return DEFAULT;
  }
}

async function writeProgress(data: unknown) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  await fs.writeFile(PROGRESS_FILE, JSON.stringify(data, null, 2));
}

export function registerProgress(app: FastifyInstance): void {
  app.get('/api/progress', async () => readProgress());
  app.put<{ Body: unknown }>('/api/progress', async (req) => {
    await writeProgress(req.body);
    return { ok: true };
  });
}
