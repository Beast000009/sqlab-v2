import pg from 'pg';
import type { ContentBundle, Problem, TestCase } from '../content-loader.js';

const { Pool } = pg;

const pool = new Pool({
  connectionString:
    process.env.DATABASE_URL ?? 'postgres://sqlab:sqlab@sandbox-pg:5432/sqlab',
  max: 10,
  idleTimeoutMillis: 30_000,
});

const FORBIDDEN_PATTERNS = [
  /\bpg_sleep\s*\(/i,
  /\bcopy\s+\w+\s+from\s+program\b/i,
  /\bpg_read_file\s*\(/i,
  /\bpg_read_server_files\b/i,
  /\bcreate\s+role\b/i,
  /\bdrop\s+role\b/i,
  /\balter\s+system\b/i,
];

function rejectForbidden(sql: string): string | null {
  for (const re of FORBIDDEN_PATTERNS) {
    if (re.test(sql)) return `Statement rejected: matches forbidden pattern (${re.source})`;
  }
  return null;
}

async function buildTemplateSchemas(content: ContentBundle): Promise<void> {
  const client = await pool.connect();
  try {
    for (const problem of content.problems.values()) {
      const schema = problem.schemaName;
      await client.query(`DROP SCHEMA IF EXISTS "${schema}" CASCADE`);
      await client.query(`CREATE SCHEMA "${schema}"`);
      if (problem.setupSql.trim()) {
        await client.query(`SET search_path TO "${schema}"`);
        await client.query(problem.setupSql);
        await client.query(`SET search_path TO public`);
      }
    }
    await client.query(`DROP SCHEMA IF EXISTS sandbox_playground CASCADE`);
    await client.query(`CREATE SCHEMA sandbox_playground`);
    await client.query(`SET search_path TO sandbox_playground`);
    await client.query(DEFAULT_PLAYGROUND_SQL);
    await client.query(`SET search_path TO public`);
  } finally {
    client.release();
  }
}

const DEFAULT_PLAYGROUND_SQL = `
CREATE TABLE IF NOT EXISTS employees (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  dept_id INT,
  salary INT,
  hire_date DATE,
  manager_id INT
);
CREATE TABLE IF NOT EXISTS departments (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  budget INT,
  location TEXT
);
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY,
  username TEXT NOT NULL,
  email TEXT,
  created_at DATE
);
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT,
  price NUMERIC(10,2),
  stock INT
);
CREATE TABLE IF NOT EXISTS orders (
  id INT PRIMARY KEY,
  user_id INT,
  product_id INT,
  quantity INT,
  total NUMERIC(10,2),
  status TEXT,
  created_at DATE
);

INSERT INTO employees VALUES
  (1,'Alice Johnson',1,95000,'2020-03-15',NULL),
  (2,'Bob Smith',    2,72000,'2019-07-22',7),
  (3,'Carol White',  1,88000,'2021-01-10',7),
  (4,'David Brown',  3,65000,'2022-05-30',6),
  (5,'Eva Martinez', 2,78000,'2020-11-15',7),
  (6,'Frank Lee',    3,92000,'2018-09-01',NULL),
  (7,'Grace Kim',    1,105000,'2017-04-12',NULL)
ON CONFLICT DO NOTHING;

INSERT INTO departments VALUES
  (1,'Engineering',500000,'New York'),
  (2,'Marketing',  200000,'Los Angeles'),
  (3,'Finance',    300000,'Chicago')
ON CONFLICT DO NOTHING;

INSERT INTO users VALUES
  (1,'alice','alice@example.com', '2023-01-15'),
  (2,'bob',  'bob@example.com',   '2023-02-20'),
  (3,'carol','carol@example.com', '2023-03-10'),
  (4,'admin','admin@vulnbank.com','2022-01-01')
ON CONFLICT DO NOTHING;

INSERT INTO products VALUES
  (1,'Wireless Headphones','Electronics', 89.99,150),
  (2,'Running Shoes',      'Sports',     129.99, 80),
  (3,'Coffee Maker',       'Kitchen',     49.99,200),
  (4,'Yoga Mat',           'Sports',      34.99,300),
  (5,'Smart Watch',        'Electronics',299.99, 50),
  (6,'Blender',            'Kitchen',     79.99,120)
ON CONFLICT DO NOTHING;

INSERT INTO orders VALUES
  (1,1,1,1, 89.99,'delivered','2024-01-10'),
  (2,2,3,2, 99.98,'delivered','2024-01-15'),
  (3,1,5,1,299.99,'shipped',  '2024-02-01'),
  (4,3,2,2,259.98,'pending',  '2024-02-15'),
  (5,2,4,3,104.97,'delivered','2024-03-01')
ON CONFLICT DO NOTHING;
`;

export interface RunResult {
  success: boolean;
  columns: string[];
  rows: unknown[][];
  rowCount: number;
  runtimeMs: number;
  error?: string;
}

export async function initSandbox(content: ContentBundle): Promise<void> {
  await waitForDb();
  await buildTemplateSchemas(content);
}

async function waitForDb(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    try {
      const c = await pool.connect();
      await c.query('SELECT 1');
      c.release();
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error('Postgres not reachable after 30 s');
}

export async function shutdownSandbox(): Promise<void> {
  await pool.end();
}

/**
 * Normalize pg.QueryResult OR pg.QueryResult[] (multi-statement) into a single shape.
 * For multi-statement queries we surface the last result that returned rows; if none
 * returned rows we surface the last result's rowCount (affected rows).
 */
function pickFinalResult(result: any): { columns: string[]; rows: unknown[][]; rowCount: number } {
  const results = Array.isArray(result) ? result : [result];
  // Prefer the last result that has rows
  for (let i = results.length - 1; i >= 0; i--) {
    const r = results[i];
    if (Array.isArray(r?.rows) && r.rows.length > 0 && Array.isArray(r?.fields) && r.fields.length > 0) {
      const cols = r.fields.map((f: any) => f.name);
      const rows = r.rows.map((row: any) => cols.map((c: string) => row[c]));
      return { columns: cols, rows, rowCount: r.rowCount ?? rows.length };
    }
  }
  // No result had rows; take the last result's metadata
  const last = results[results.length - 1] ?? {};
  const cols = Array.isArray(last.fields) ? last.fields.map((f: any) => f.name) : [];
  const rows = Array.isArray(last.rows)
    ? last.rows.map((row: any) => cols.map((c: string) => row[c]))
    : [];
  return { columns: cols, rows, rowCount: last.rowCount ?? 0 };
}

function bareCloneSchemaSql(srcSchema: string, dstSchema: string): string {
  return `
    DO $$
    DECLARE
      r record;
      tbl_list text;
    BEGIN
      EXECUTE 'CREATE SCHEMA "' || '${dstSchema}' || '"';
      FOR r IN
        SELECT tablename FROM pg_tables WHERE schemaname = '${srcSchema}'
      LOOP
        EXECUTE format('CREATE TABLE %I.%I (LIKE %I.%I INCLUDING ALL)',
                       '${dstSchema}', r.tablename, '${srcSchema}', r.tablename);
        EXECUTE format('INSERT INTO %I.%I SELECT * FROM %I.%I',
                       '${dstSchema}', r.tablename, '${srcSchema}', r.tablename);
      END LOOP;
    END $$;
  `;
}

export async function runForProblem(
  problem: Problem,
  userSql: string,
): Promise<RunResult> {
  const forbid = rejectForbidden(userSql);
  if (forbid) {
    return { success: false, columns: [], rows: [], rowCount: 0, runtimeMs: 0, error: forbid };
  }

  const runSchema = `run_${problem.id.replace(/-/g, '_')}_${Date.now()}_${Math.floor(Math.random() * 1e6)}`;
  const client = await pool.connect();
  const t0 = Date.now();
  try {
    await client.query(bareCloneSchemaSql(problem.schemaName, runSchema));
    await client.query(`SET search_path TO "${runSchema}", public`);
    await client.query('SET LOCAL statement_timeout = 2000');
    const result = await client.query(userSql);
    const runtimeMs = Date.now() - t0;
    const final = pickFinalResult(result);
    return { success: true, columns: final.columns, rows: final.rows, rowCount: final.rowCount, runtimeMs };
  } catch (err: any) {
    return {
      success: false,
      columns: [],
      rows: [],
      rowCount: 0,
      runtimeMs: Date.now() - t0,
      error: err.message ?? String(err),
    };
  } finally {
    try {
      await client.query(`DROP SCHEMA IF EXISTS "${runSchema}" CASCADE`);
      await client.query(`SET search_path TO public`);
    } catch {}
    client.release();
  }
}

async function playgroundSeedIntact(client: pg.PoolClient): Promise<boolean> {
  const { rows } = await client.query(
    `SELECT COUNT(*)::INT AS n FROM information_schema.tables
     WHERE table_schema = 'sandbox_playground'
       AND table_name IN ('employees','departments','users','products','orders')`,
  );
  return rows[0]?.n === 5;
}

export async function runOnPlayground(userSql: string): Promise<RunResult> {
  const forbid = rejectForbidden(userSql);
  if (forbid) {
    return { success: false, columns: [], rows: [], rowCount: 0, runtimeMs: 0, error: forbid };
  }
  const client = await pool.connect();
  const t0 = Date.now();
  try {
    // Self-heal: if the user dropped a seed table, re-seed before running their query.
    if (!(await playgroundSeedIntact(client))) {
      await client.query(`DROP SCHEMA IF EXISTS sandbox_playground CASCADE`);
      await client.query(`CREATE SCHEMA sandbox_playground`);
      await client.query(`SET search_path TO sandbox_playground`);
      await client.query(DEFAULT_PLAYGROUND_SQL);
    }
    await client.query(`SET search_path TO sandbox_playground, public`);
    await client.query('SET LOCAL statement_timeout = 2000');
    const result = await client.query(userSql);
    const runtimeMs = Date.now() - t0;
    const final = pickFinalResult(result);
    return { success: true, columns: final.columns, rows: final.rows, rowCount: final.rowCount, runtimeMs };
  } catch (err: any) {
    return {
      success: false,
      columns: [],
      rows: [],
      rowCount: 0,
      runtimeMs: Date.now() - t0,
      error: err.message ?? String(err),
    };
  } finally {
    try {
      await client.query(`SET search_path TO public`);
    } catch {}
    client.release();
  }
}

export async function resetPlayground(): Promise<void> {
  const client = await pool.connect();
  try {
    await client.query(`DROP SCHEMA IF EXISTS sandbox_playground CASCADE`);
    await client.query(`CREATE SCHEMA sandbox_playground`);
    await client.query(`SET search_path TO sandbox_playground`);
    await client.query(DEFAULT_PLAYGROUND_SQL);
    await client.query(`SET search_path TO public`);
  } finally {
    client.release();
  }
}

export function compareResult(result: RunResult, test: TestCase): { passed: boolean; reason?: string } {
  if (!result.success) return { passed: false, reason: result.error };
  const expCols = test.expected.columns;
  const expRows = test.expected.rows;

  if (expCols.length && JSON.stringify(expCols) !== JSON.stringify(result.columns)) {
    return {
      passed: false,
      reason: `Column mismatch: expected [${expCols.join(', ')}], got [${result.columns.join(', ')}]`,
    };
  }
  if (expRows.length !== result.rows.length) {
    return {
      passed: false,
      reason: `Row count: expected ${expRows.length}, got ${result.rows.length}`,
    };
  }

  const norm = (r: unknown[]) => r.map((v) => (v instanceof Date ? v.toISOString().slice(0, 10) : v === null ? null : typeof v === 'number' ? v : String(v)));
  const exp = expRows.map(norm);
  const got = result.rows.map(norm);

  if (test.expected.orderSensitive !== false) {
    for (let i = 0; i < exp.length; i++) {
      if (JSON.stringify(exp[i]) !== JSON.stringify(got[i])) {
        return { passed: false, reason: `Row ${i + 1} mismatch.` };
      }
    }
    return { passed: true };
  } else {
    const sortKey = (r: unknown[]) => JSON.stringify(r);
    const a = [...exp].map(sortKey).sort();
    const b = [...got].map(sortKey).sort();
    for (let i = 0; i < a.length; i++) {
      if (a[i] !== b[i]) return { passed: false, reason: `Row set mismatch.` };
    }
    return { passed: true };
  }
}
