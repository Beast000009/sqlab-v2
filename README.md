# SQLab — Local-first SQL Learning Platform

> Open-source, self-contained, LeetCode-grade SQL learning with **real PostgreSQL** execution and **real isolated SQL-injection CTF labs**. `git clone && docker compose up` — that's it.

[![ci](https://github.com/your-org/sqlab/actions/workflows/ci.yml/badge.svg)](https://github.com/your-org/sqlab/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

## What you get

- **45 SQL exercises** across 10 modules: foundations → aggregation → joins → sets/strings → subqueries → window functions → CTEs → Postgres extensions → DML/DDL → performance.
- **11 LeetCode-style challenges** with hints + canonical solutions.
- **12 theory lessons** with code examples, function tables, and "common mistake" tips.
- **8 SQL-injection CTF labs**, all backed by **real vulnerable PHP+MySQL containers** running on an isolated Docker network. Every flag is a real flag, captured from real apps.
- **Server-side validation** — exercises grade on the API, not in browser JS.
- **`EXPLAIN ANALYZE` viewer** — paste a query, get the real Postgres plan tree.
- **Markdown/YAML content layer** — add a new problem by dropping a YAML file. No code changes.

## Quickstart

Requirements: Docker 24+ with Compose v2.

```bash
git clone https://github.com/your-org/sqlab.git
cd sqlab
cp .env.example .env
docker compose up -d --build
```

Now open:

| URL                      | What it is                                                   |
| ------------------------ | ------------------------------------------------------------ |
| http://localhost:3000    | The SQLab web app — start here                               |
| http://localhost:4000    | The API — runs against the real Postgres sandbox             |
| http://localhost:8088    | VulnerableBank — CTF target for OR 1=1 / auth-bypass labs    |
| http://localhost:8089    | VulnShop — CTF target hub for the 7 advanced injection labs  |

> ⚠️ **Warning:** the CTF targets at `:8088` and `:8089` are **intentionally vulnerable**. Never expose these to the public internet.

## Architecture

```
┌─────────────────────────────────────────────────────────────────────┐
│  Host (Docker Engine)                                               │
│                                                                     │
│  ┌─────────┐    ┌──────────┐    ┌───────────────────────────────┐   │
│  │  web    │───▶│  api     │───▶│  sandbox-pg  (PostgreSQL 16)  │   │
│  │  :3000  │    │  :4000   │    │  shared playground schema     │   │
│  │  nginx  │    │  Fastify │    └───────────────────────────────┘   │
│  └─────────┘    └──────────┘                                        │
│                                                                     │
│  ─── isolated sqlab-ctf network ───────────────────────────────     │
│  ┌──────────────────────┐    ┌──────────────────┐                   │
│  │ ctf-vulnerable-bank  │───▶│  ctf-db (MySQL)  │                   │
│  │ :8088   (real PHP)   │    │                  │                   │
│  └──────────────────────┘    └──────────────────┘                   │
│  ┌──────────────────────┐    ┌──────────────────┐                   │
│  │ ctf-vulnshop         │───▶│  ctf-shop-db     │                   │
│  │ :8089 (7 vuln pages) │    │  (MySQL)         │                   │
│  └──────────────────────┘    └──────────────────┘                   │
└─────────────────────────────────────────────────────────────────────┘
```

See [ARCHITECTURE.md](ARCHITECTURE.md) for a deeper walkthrough.

## Adding content

No code changes needed. Drop a YAML file in `content/`:

```
content/exercises/ex-my-problem.yml
content/challenges/ch-my-problem.yml
content/injection-labs/inj-my-attack.yml
content/theory/my-lesson.yml
```

Then `docker compose restart api` and it appears. See [CONTRIBUTING.md](CONTRIBUTING.md) for the schema.

## Development

```bash
# Hot-reload mode (api uses tsx watch, web hot-mounts the static folder)
docker compose -f docker-compose.yml -f docker-compose.dev.yml up

# Smoke-test the running stack
./scripts/smoke.sh

# Reset the sandbox DB
make reset-db
```

## Stack

- **Frontend** — React 18 via Babel-standalone (no build step, inline JSX in original-prototype shape)
- **Backend** — Node 20 + Fastify + TypeScript + pg (PostgreSQL driver)
- **DB** — PostgreSQL 16 alpine (sandbox), MySQL 8 (CTF targets)
- **CTF apps** — PHP 8.2 + Apache, deliberately vulnerable
- **Orchestration** — Docker Compose v2 + named volumes + isolated network for CTF
- **CI/CD** — GitHub Actions, multi-arch `linux/amd64`+`linux/arm64` images published to GHCR on tags

## License

MIT — see [LICENSE](LICENSE).

## Acknowledgements

Curriculum synthesized from:
- [SQLBolt](https://sqlbolt.com/)
- [PostgreSQL Tutorial](https://www.postgresql.org/docs/current/tutorial.html)
- [LeetCode SQL 50](https://leetcode.com/studyplan/top-sql-50/)
- [Mode SQL Tutorial](https://www.thoughtspot.com/sql-tutorial)
- [PortSwigger Web Security Academy](https://portswigger.net/web-security/learning-paths/sql-injection)
