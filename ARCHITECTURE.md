# SQLab — Architecture

## Components

```
apps/web      — static SPA (HTML + Babel-standalone JSX)
apps/api      — Fastify + TypeScript, talks to Postgres
content/      — all curriculum (markdown + YAML)
ctf-targets/  — vulnerable PHP apps for CTF labs
scripts/      — smoke test, preview proxies
```

## Request lifecycle (exercise)

```
Browser
  └──[1] POST /api/exercises/ex-where/submit  { sql }
       └── nginx (web container) proxies to api:4000
            └── runOnPlayground(sql)   ── ► sandbox-pg (Postgres 16)
                 ◄── rows + columns
            └── validateResult(...)
       ◄── { validated: true|false, reason?, rows, columns, runtimeMs }
  ◄── UI shows ✓ Solved / ✗ Wrong row count
```

Validation is **declarative** — exercises define their `validate:` spec in YAML:

```yaml
validate:
  row_count: 7
  required_columns: [name, salary]
  descending_numeric: salary
```

The same spec is enforced both client-side (for instant feedback in the original
`r => r.success && r.rows.length === N` shape) and server-side (in
[`apps/api/src/exec/declarative-validator.ts`](apps/api/src/exec/declarative-validator.ts))
so progress can't be faked.

## Postgres sandbox

A single shared schema (`sandbox_playground`) seeded at API boot with:

- `employees` (7 rows)
- `departments` (3 rows)
- `users` (4 rows)
- `products` (6 rows)
- `orders` (5 rows)

Every exercise runs against this schema. Each connection sets
`SET LOCAL statement_timeout = 2000` so runaway queries can't hang the API.

Forbidden patterns (e.g. `pg_sleep`, `COPY FROM PROGRAM`, `pg_read_file`,
`ALTER SYSTEM`, `CREATE/DROP ROLE`) are rejected up-front in
[`apps/api/src/exec/runner.ts`](apps/api/src/exec/runner.ts).

## CTF target architecture

Each CTF lab is a real, intentionally-vulnerable web app running in its own
container on the `sqlab-ctf` network, with its own MySQL database that holds
real planted flags.

- `ctf-vulnerable-bank` — single-page login (`/`), vulnerable to OR 1=1.
- `ctf-vulnshop` — 7 vulnerable endpoints (`admin-login.php`, `search.php`,
  `product.php`, `check.php`, `lookup.php`, `comment.php`, `profile.php`),
  one per attack class (comment, UNION, blind boolean, time-based, error-based,
  stacked queries, second-order).

Each endpoint detects a successful attack and **reveals the planted flag** in
the response. Flags are then submitted via the SQLab UI to
`POST /api/ctf/:id/submit` for verification.

## Content model

All curriculum lives under `content/`:

```
content/
  curriculum.yml          # track + module + lesson tree
  db-schema.yml           # table metadata used by schema panels
  exercises/*.yml         # one per exercise
  challenges/*.yml        # one per LeetCode-style challenge
  injection-labs/*.yml    # one per CTF lab (links to a target_url)
  theory/*.yml            # one per theory lesson (sectioned content)
```

The API loads all of this at boot via
[`apps/api/src/curriculum-loader.ts`](apps/api/src/curriculum-loader.ts)
and exposes the aggregate at `GET /api/curriculum`. The frontend's
`app-data.js` fetches it on first load and hydrates the same
`window.{EXERCISES, CHALLENGES, INJECTION_LABS, CURRICULUM, THEORY_CONTENT,
DB_SCHEMA}` globals the original UI consumes.

## API surface

| Verb · Path                              | Purpose                                                |
| ---------------------------------------- | ------------------------------------------------------ |
| `GET  /api/health`                       | Liveness probe                                         |
| `GET  /api/curriculum`                   | All content the UI needs                               |
| `POST /api/sandbox/execute`              | Free-form query → real Postgres                        |
| `POST /api/sandbox/reset`                | Restore seed data                                      |
| `POST /api/exercises/:id/submit`         | Server-side validated submission                       |
| `POST /api/explain`                      | EXPLAIN / EXPLAIN ANALYZE plan as text                 |
| `GET  /api/ctf/labs`                     | List of CTF labs with their target URLs                |
| `POST /api/ctf/:id/submit`               | Submit a captured flag, get verdict                    |
| `GET  /api/progress`                     | Read local-progress JSON                               |
| `PUT  /api/progress`                     | Persist local progress                                 |

## Why local-first?

- No user accounts → no auth attack surface, no PII, no GDPR.
- All data in `data/` volume → backup is a file copy.
- Anyone with Docker can run the whole platform offline.
- Forkable and self-hostable by definition — the GitHub release contains
  everything needed.

## Security posture

This project ships intentionally vulnerable applications. They are **only
safe** when:

- The `sqlab-ctf` network is **not exposed** to public traffic
- You run on `localhost` or a private LAN
- You **don't reuse the same MySQL volume across deployments**, since flags
  are seeded once and persist

Never deploy SQLab to a public-facing host. There are loud warnings on every
CTF target page and in the README.
