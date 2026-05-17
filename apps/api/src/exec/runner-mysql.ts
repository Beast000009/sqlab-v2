// MySQL counterpart to runner.ts (Postgres).
// Mirrors the same RunResult contract.

import mysql from 'mysql2/promise';
import type { RunResult } from './runner.js';

let pool: mysql.Pool | null = null;

function getPool(): mysql.Pool {
  if (!pool) {
    const url = process.env.MYSQL_URL ?? 'mysql://sqlab:sqlab@sandbox-mysql:3306/sqlab';
    pool = mysql.createPool({
      uri: url,
      connectionLimit: 10,
      multipleStatements: true, // allow `INSERT; SELECT` in playground
      dateStrings: true,        // dates as 'YYYY-MM-DD' (matches pg output style)
    });
  }
  return pool;
}

const FORBIDDEN_PATTERNS = [
  /\bsleep\s*\(/i,                // MySQL has SLEEP() — disable in playground (CTF uses it on its own MySQL)
  /\bbenchmark\s*\(/i,
  /\bload_file\s*\(/i,
  /\binto\s+outfile\b/i,
  /\binto\s+dumpfile\b/i,
  /\bcreate\s+user\b/i,
  /\bdrop\s+user\b/i,
];

function rejectForbidden(sql: string): string | null {
  for (const re of FORBIDDEN_PATTERNS) {
    if (re.test(sql)) return `Statement rejected: matches forbidden pattern (${re.source})`;
  }
  return null;
}

// Seed identical to the Postgres playground, but MySQL syntax.
const SEED_SQL = `
CREATE TABLE IF NOT EXISTS employees (
  id INT PRIMARY KEY, name VARCHAR(100) NOT NULL, dept_id INT, salary INT,
  hire_date DATE, manager_id INT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS departments (
  id INT PRIMARY KEY, name VARCHAR(100) NOT NULL, budget INT, location VARCHAR(100)
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS users (
  id INT PRIMARY KEY, username VARCHAR(64) NOT NULL, email VARCHAR(120), created_at DATE
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS products (
  id INT PRIMARY KEY, name VARCHAR(100) NOT NULL, category VARCHAR(50),
  price DECIMAL(10,2), stock INT
) ENGINE=InnoDB;
CREATE TABLE IF NOT EXISTS orders (
  id INT PRIMARY KEY, user_id INT, product_id INT, quantity INT,
  total DECIMAL(10,2), status VARCHAR(20), created_at DATE
) ENGINE=InnoDB;

INSERT IGNORE INTO employees VALUES
  (1,'Alice Johnson',1,95000,'2020-03-15',NULL),
  (2,'Bob Smith',    2,72000,'2019-07-22',7),
  (3,'Carol White',  1,88000,'2021-01-10',7),
  (4,'David Brown',  3,65000,'2022-05-30',6),
  (5,'Eva Martinez', 2,78000,'2020-11-15',7),
  (6,'Frank Lee',    3,92000,'2018-09-01',NULL),
  (7,'Grace Kim',    1,105000,'2017-04-12',NULL);

INSERT IGNORE INTO departments VALUES
  (1,'Engineering',500000,'New York'),
  (2,'Marketing',  200000,'Los Angeles'),
  (3,'Finance',    300000,'Chicago');

INSERT IGNORE INTO users VALUES
  (1,'alice','alice@example.com', '2023-01-15'),
  (2,'bob',  'bob@example.com',   '2023-02-20'),
  (3,'carol','carol@example.com', '2023-03-10'),
  (4,'admin','admin@vulnbank.com','2022-01-01');

INSERT IGNORE INTO products VALUES
  (1,'Wireless Headphones','Electronics', 89.99,150),
  (2,'Running Shoes',      'Sports',     129.99, 80),
  (3,'Coffee Maker',       'Kitchen',     49.99,200),
  (4,'Yoga Mat',           'Sports',      34.99,300),
  (5,'Smart Watch',        'Electronics',299.99, 50),
  (6,'Blender',            'Kitchen',     79.99,120);

INSERT IGNORE INTO orders VALUES
  (1,1,1,1, 89.99,'delivered','2024-01-10'),
  (2,2,3,2, 99.98,'delivered','2024-01-15'),
  (3,1,5,1,299.99,'shipped',  '2024-02-01'),
  (4,3,2,2,259.98,'pending',  '2024-02-15'),
  (5,2,4,3,104.97,'delivered','2024-03-01');
`;

async function seedIntact(conn: mysql.PoolConnection): Promise<boolean> {
  const [rows] = await conn.query<any[]>(
    `SELECT COUNT(*) AS n FROM information_schema.tables
     WHERE table_schema = DATABASE()
       AND table_name IN ('employees','departments','users','products','orders')`,
  );
  return rows[0]?.n === 5;
}

async function reseed(conn: mysql.PoolConnection): Promise<void> {
  await conn.query(SEED_SQL);
}

export async function initMysqlSandbox(): Promise<void> {
  await waitForDb();
  const conn = await getPool().getConnection();
  try {
    await reseed(conn);
  } finally {
    conn.release();
  }
}

async function waitForDb(): Promise<void> {
  for (let i = 0; i < 30; i++) {
    try {
      const c = await getPool().getConnection();
      await c.query('SELECT 1');
      c.release();
      return;
    } catch {
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
  throw new Error('MySQL not reachable after 30 s');
}

export async function shutdownMysql(): Promise<void> {
  if (pool) await pool.end();
}

function unwrap(result: any): { columns: string[]; rows: unknown[][]; rowCount: number } {
  // mysql2 returns [rows, fields] for SELECT, OkPacket for INSERT/UPDATE/DELETE/DDL.
  // For multi-statement, returns array of either.
  const last = Array.isArray(result) && result.length > 0 ? result[result.length - 1] : result;

  // SELECT-style result: { rows, fields } or just an array of rows
  if (Array.isArray(last)) {
    // result was [rows, fields] (single query) — but we already unwrapped via last? Re-check.
    return rowsToTuple(last as any[], []);
  }
  if (last && Array.isArray((last as any).rows) && Array.isArray((last as any).fields)) {
    return rowsToTuple((last as any).rows, (last as any).fields);
  }
  // OkPacket: { affectedRows, insertId, ... }
  if (last && typeof (last as any).affectedRows === 'number') {
    return { columns: [], rows: [], rowCount: (last as any).affectedRows };
  }
  return { columns: [], rows: [], rowCount: 0 };
}

function rowsToTuple(rows: any[], fields: any[]): { columns: string[]; rows: unknown[][]; rowCount: number } {
  const cols = fields && fields.length > 0
    ? fields.map((f: any) => f.name)
    : (rows.length > 0 ? Object.keys(rows[0]) : []);
  const tuples = rows.map((r: any) => cols.map((c) => r[c]));
  return { columns: cols, rows: tuples, rowCount: tuples.length };
}

export async function runOnPlaygroundMysql(userSql: string): Promise<RunResult> {
  const forbid = rejectForbidden(userSql);
  if (forbid) {
    return { success: false, columns: [], rows: [], rowCount: 0, runtimeMs: 0, error: forbid };
  }
  const conn = await getPool().getConnection();
  const t0 = Date.now();
  try {
    if (!(await seedIntact(conn))) await reseed(conn);
    await conn.query('SET SESSION max_execution_time = 2000');

    // mysql2 .query returns Promise<[result, fields?]>
    const [res, fields] = await conn.query(userSql);
    const runtimeMs = Date.now() - t0;

    // Handle multi-statement (res is array of results) vs single
    let final;
    if (Array.isArray(res) && res.length > 0 && (Array.isArray(res[0]) || (res[0] as any)?.affectedRows !== undefined)) {
      // Multi-statement: res is array of [rows] or [OkPacket]
      // The fields parallel array gives field metadata for each
      const lastIdx = res.length - 1;
      const lastRes = res[lastIdx];
      const lastFields = (fields as any)?.[lastIdx];
      if (Array.isArray(lastRes)) {
        final = rowsToTuple(lastRes, lastFields ?? []);
      } else {
        final = { columns: [], rows: [], rowCount: (lastRes as any).affectedRows ?? 0 };
      }
    } else {
      // Single statement
      if (Array.isArray(res)) {
        final = rowsToTuple(res as any[], (fields as any) ?? []);
      } else {
        final = { columns: [], rows: [], rowCount: (res as any).affectedRows ?? 0 };
      }
    }

    return { success: true, columns: final.columns, rows: final.rows, rowCount: final.rowCount, runtimeMs };
  } catch (err: any) {
    return {
      success: false, columns: [], rows: [], rowCount: 0,
      runtimeMs: Date.now() - t0,
      error: err.sqlMessage ?? err.message ?? String(err),
    };
  } finally {
    conn.release();
  }
}

export async function resetPlaygroundMysql(): Promise<void> {
  const conn = await getPool().getConnection();
  try {
    await conn.query(
      `DROP TABLE IF EXISTS orders, products, users, departments, employees`,
    );
    await reseed(conn);
  } finally {
    conn.release();
  }
}

export async function explainMysql(sql: string, analyze: boolean): Promise<{ success: boolean; plan: string; runtimeMs?: number; error?: string }> {
  const forbid = rejectForbidden(sql);
  if (forbid) return { success: false, plan: '', error: forbid };
  const conn = await getPool().getConnection();
  const t0 = Date.now();
  try {
    // MySQL 8.0+: EXPLAIN FORMAT=TREE works for SELECT (and gives readable tree).
    // EXPLAIN ANALYZE actually executes.
    const prefix = analyze ? 'EXPLAIN ANALYZE ' : 'EXPLAIN FORMAT=TREE ';
    const [res] = await conn.query(prefix + sql);
    const runtimeMs = Date.now() - t0;
    if (Array.isArray(res) && res.length > 0) {
      const first = res[0] as Record<string, unknown>;
      const planText = Object.values(first).join('\n');
      return { success: true, plan: planText, runtimeMs };
    }
    return { success: true, plan: '(empty plan)', runtimeMs };
  } catch (err: any) {
    return { success: false, plan: '', error: err.sqlMessage ?? err.message ?? String(err) };
  } finally {
    conn.release();
  }
}
