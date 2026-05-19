import { promises as fs } from 'fs';
import path from 'path';
import matter from 'gray-matter';
import YAML from 'yaml';
import { marked } from 'marked';

export type Difficulty = 'easy' | 'medium' | 'hard';

export interface TestCase {
  name: string;
  visible: boolean;
  setupOverride?: string;
  expected: {
    columns: string[];
    rows: unknown[][];
    orderSensitive?: boolean;
  };
}

export interface Problem {
  id: string;
  slug: string;
  title: string;
  difficulty: Difficulty;
  topics: string[];
  module?: string;
  estimatedMinutes?: number;
  descriptionHtml: string;
  descriptionMd: string;
  setupSql: string;
  solutionSql: string;
  tests: TestCase[];
  hintsMd: string;
  editorialHtml: string;
  schemaName: string;
}

export interface Lesson {
  id: string;
  module: string;
  title: string;
  track?: string;
  readTime?: string;
  bodyHtml: string;
}

export interface Module {
  id: string;
  title: string;
  description?: string;
  lessons: string[];
  problems: string[];
}

export interface Track {
  id: string;
  title: string;
  subtitle?: string;
  accent?: string;
  modules: Module[];
}

export interface ContentBundle {
  tracks: Track[];
  problems: Map<string, Problem>;
  lessons: Map<string, Lesson>;
}

// Problem ids become SQL schema names (tpl_<id>, run_<id>_...) and are
// string-interpolated into DDL. Content is added by dropping YAML files, so
// treat the id as untrusted input and enforce a strict identifier shape.
export const SAFE_ID = /^[a-z0-9][a-z0-9_-]{0,62}$/;
export function assertSafeId(id: string, dir: string): void {
  if (!SAFE_ID.test(id)) {
    throw new Error(
      `Invalid problem id "${id}" (from ${dir}): must match ${SAFE_ID.source}`,
    );
  }
}

async function readFileSafe(p: string): Promise<string> {
  try {
    return await fs.readFile(p, 'utf-8');
  } catch {
    return '';
  }
}

function slugFromDir(d: string): string {
  return path.basename(d);
}

async function loadProblem(dir: string, difficulty: Difficulty): Promise<Problem | null> {
  const problemMd = await readFileSafe(path.join(dir, 'problem.md'));
  if (!problemMd) return null;

  const fm = matter(problemMd);
  const setupSql = await readFileSafe(path.join(dir, 'setup.sql'));
  const solutionSql = await readFileSafe(path.join(dir, 'solution.sql'));
  const testsYml = await readFileSafe(path.join(dir, 'tests.yml'));
  const hintsMd = await readFileSafe(path.join(dir, 'hints.md'));
  const editorialMd = await readFileSafe(path.join(dir, 'editorial.md'));

  const tests: TestCase[] = [];
  if (testsYml) {
    const parsed = YAML.parse(testsYml);
    for (const t of parsed?.tests ?? []) {
      tests.push({
        name: t.name,
        visible: !!t.visible,
        setupOverride: t.setup_override,
        expected: {
          columns: t.expected?.columns ?? [],
          rows: t.expected?.rows ?? [],
          orderSensitive: t.expected?.order_sensitive ?? true,
        },
      });
    }
  }

  const slug = slugFromDir(dir);
  const id = fm.data.id ?? slug;
  assertSafeId(id, dir);
  return {
    id,
    slug,
    title: fm.data.title ?? slug,
    difficulty,
    topics: fm.data.topics ?? [],
    module: fm.data.module,
    estimatedMinutes: fm.data.estimated_minutes,
    descriptionMd: fm.content,
    descriptionHtml: await marked.parse(fm.content),
    setupSql,
    solutionSql,
    tests,
    hintsMd,
    editorialHtml: editorialMd ? await marked.parse(editorialMd) : '',
    schemaName: `tpl_${id.replace(/-/g, '_')}`,
  };
}

async function loadLesson(filePath: string, moduleId: string): Promise<Lesson | null> {
  const raw = await readFileSafe(filePath);
  if (!raw) return null;
  const fm = matter(raw);
  const id = fm.data.id ?? path.basename(filePath, '.md');
  return {
    id,
    module: moduleId,
    title: fm.data.title ?? id,
    track: fm.data.track,
    readTime: fm.data.read_time,
    bodyHtml: await marked.parse(fm.content),
  };
}

export async function loadContent(rootDir: string): Promise<ContentBundle> {
  const bundle: ContentBundle = { tracks: [], problems: new Map(), lessons: new Map() };

  for (const difficulty of ['easy', 'medium', 'hard'] as Difficulty[]) {
    const diffDir = path.join(rootDir, 'problems', difficulty);
    let entries: string[] = [];
    try {
      entries = await fs.readdir(diffDir);
    } catch {
      continue;
    }
    for (const entry of entries) {
      const probDir = path.join(diffDir, entry);
      const stat = await fs.stat(probDir);
      if (!stat.isDirectory()) continue;
      const p = await loadProblem(probDir, difficulty);
      if (p) bundle.problems.set(p.id, p);
    }
  }

  const modulesDir = path.join(rootDir, 'modules');
  let moduleEntries: string[] = [];
  try {
    moduleEntries = await fs.readdir(modulesDir);
  } catch {
    moduleEntries = [];
  }
  for (const entry of moduleEntries) {
    const modDir = path.join(modulesDir, entry);
    const modStat = await fs.stat(modDir);
    if (!modStat.isDirectory()) continue;

    const modYml = await readFileSafe(path.join(modDir, 'module.yml'));
    const modMeta = modYml ? YAML.parse(modYml) : {};
    const moduleId = modMeta.id ?? entry;

    const files = (await fs.readdir(modDir)).filter((f) => f.endsWith('.md'));
    for (const f of files) {
      const lesson = await loadLesson(path.join(modDir, f), moduleId);
      if (lesson) bundle.lessons.set(lesson.id, lesson);
    }
  }

  const tracksYml = await readFileSafe(path.join(rootDir, 'tracks.yml'));
  if (tracksYml) {
    const parsed = YAML.parse(tracksYml);
    for (const t of parsed?.tracks ?? []) {
      bundle.tracks.push({
        id: t.id,
        title: t.title,
        subtitle: t.subtitle,
        accent: t.accent,
        modules: (t.modules ?? []).map((m: any) => ({
          id: m.id,
          title: m.title,
          description: m.description,
          lessons: m.lessons ?? [],
          problems: m.problems ?? [],
        })),
      });
    }
  }

  return bundle;
}
