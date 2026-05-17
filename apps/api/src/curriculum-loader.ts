import { promises as fs } from 'fs';
import path from 'path';
import YAML from 'yaml';
import { marked } from 'marked';

export interface CurriculumBundle {
  exercises: Record<string, any>;
  challenges: any[];
  injectionLabs: Record<string, any>;
  theoryContent: Record<string, any>;
  curriculum: any;
  dbSchema: Record<string, any>;
}

async function readYamlDir(dir: string): Promise<any[]> {
  let entries: string[] = [];
  try { entries = await fs.readdir(dir); } catch { return []; }
  const out: any[] = [];
  for (const f of entries) {
    if (!f.endsWith('.yml') && !f.endsWith('.yaml')) continue;
    const raw = await fs.readFile(path.join(dir, f), 'utf-8');
    out.push(YAML.parse(raw));
  }
  return out;
}

async function readYamlFile(p: string): Promise<any> {
  try {
    const raw = await fs.readFile(p, 'utf-8');
    return YAML.parse(raw);
  } catch {
    return null;
  }
}

export async function loadCurriculum(rootDir: string): Promise<CurriculumBundle> {
  const [exerciseList, challengeList, labList, theoryList, curriculum, dbSchema] = await Promise.all([
    readYamlDir(path.join(rootDir, 'exercises')),
    readYamlDir(path.join(rootDir, 'challenges')),
    readYamlDir(path.join(rootDir, 'injection-labs')),
    readYamlDir(path.join(rootDir, 'theory')),
    readYamlFile(path.join(rootDir, 'curriculum.yml')),
    readYamlFile(path.join(rootDir, 'db-schema.yml')),
  ]);

  // Convert markdown editorial → HTML (if author wrote markdown). Pass HTML through unchanged.
  const renderEditorial = async (s: string | undefined | null): Promise<string> => {
    if (!s) return '';
    const trimmed = String(s).trim();
    if (trimmed.startsWith('<')) return trimmed; // already HTML
    return String(await marked.parse(trimmed));
  };

  const exercises: Record<string, any> = {};
  for (const e of exerciseList) {
    if (e.editorial) e.editorial = await renderEditorial(e.editorial);
    exercises[e.id] = e;
  }

  for (const c of challengeList) {
    if (c.editorial) c.editorial = await renderEditorial(c.editorial);
  }

  const injectionLabs: Record<string, any> = {};
  for (const l of labList) injectionLabs[l.id] = l;

  const theoryContent: Record<string, any> = {};
  for (const t of theoryList) theoryContent[t.id] = t;

  challengeList.sort((a, b) => {
    const na = parseInt(String(a.id).replace(/[^\d]/g, ''), 10);
    const nb = parseInt(String(b.id).replace(/[^\d]/g, ''), 10);
    return na - nb;
  });

  return {
    exercises,
    challenges: challengeList,
    injectionLabs,
    theoryContent,
    curriculum: curriculum ?? { tracks: [] },
    dbSchema: dbSchema ?? {},
  };
}
