# Contributing to SQLab

Thanks for considering a contribution! SQLab is built so that **adding content
shouldn't require touching code** — most contributions are a single YAML file.

## Adding a new exercise

Create `content/exercises/ex-my-slug.yml`:

```yaml
id: ex-my-slug                       # unique kebab-case id
title: Friendly Title
difficulty: easy                     # easy | medium | hard
topic: SELECT                        # free-form tag shown in the UI
tables: [employees, departments]     # tables the user will query

description: |
  <p>HTML allowed. Use <code>code</code> spans, <strong>bold</strong>,
  <em>italic</em>.</p>
  <p class="ex-note">Expected: 4 rows.</p>

hint: |
  HTML allowed. One concise hint per exercise.

starterCode: |
  -- code shown in the editor by default
  SELECT 

solution: |
  -- The full canonical solution. Used by the "Show solution" button
  -- after 2+ failed attempts.
  SELECT id, name FROM employees WHERE salary > 80000;

successMsg: Found the high earners!

validate:                             # declarative spec; see below
  row_count: 4
```

### Declarative validators

The validator is enforced **client-side and server-side**. Supported fields:

| Field                  | Meaning                                                   |
| ---------------------- | --------------------------------------------------------- |
| `row_count: N`         | Exactly N rows returned                                   |
| `row_count_min: N`     | At least N rows                                           |
| `row_count_max: N`     | At most N rows                                            |
| `required_columns: []` | All listed columns must appear (case-insensitive)         |
| `descending_numeric: x`| Column `x` is non-strictly decreasing across rows         |
| `ascending_numeric: x` | Column `x` is non-strictly increasing                     |

If you need richer validation, file an issue describing the shape — we'll
extend the spec.

## Adding a CTF lab

1. Add `content/injection-labs/inj-my-attack.yml`:

   ```yaml
   id: inj-my-attack
   title: Some Vulnerability
   difficulty: medium
   type: search                       # login | search
   target_url: http://localhost:8089/my-page.php
   target: VulnShop — My Page
   objective: …
   context: …
   template: |
     SELECT * FROM products WHERE id = {ID}
   fields:
     - { key: ID, label: Product ID, placeholder: "..." }
   detectExpr: "/regex/i.test(vals.ID||'')"   # JS-eval'd client-side
   hints:
     - "..."
   solution: { ID: "..." }
   explanation: |
     What the attack does, in HTML.
   defense: |
     How to prevent it.
   ```

2. Add the corresponding PHP page under
   `ctf-targets/vulnshop/src/my-page.php` (or a brand new container under
   `ctf-targets/`).

3. Register its flag in
   [`apps/api/src/routes/ctf.ts`](apps/api/src/routes/ctf.ts) `FLAGS` map.

4. Rebuild: `docker compose build ctf-vulnshop && docker compose up -d`.

## Adding a theory lesson

Create `content/theory/my-id.yml` — see existing files for the section shape
(`intro`, `heading`, `text`, `code`, `list`, `tip`, `func-table`).

## Wiring it into the curriculum

Edit `content/curriculum.yml` to slot your new lesson into a module:

```yaml
- id: l-99-1, title: "My new lesson", type: exercise, difficulty: easy, exerciseId: ex-my-slug
```

## Local dev loop

```bash
docker compose -f docker-compose.yml -f docker-compose.dev.yml up
# Web changes (JSX, CSS) — refresh browser
# API changes (.ts) — auto-reloaded by tsx watch
# Content changes (.yml) — `docker compose restart api`
```

## Smoke test before opening a PR

```bash
./scripts/smoke.sh
```

All checks must pass.

## Code style

- API: TypeScript, strict mode, no `any` unless interfacing with `pg` driver.
- Frontend: keep the original-prototype JSX shape — don't introduce a build
  step. Babel-standalone is fine.
- YAML: 2-space indent, quote any string containing a colon-space.
- PHP CTF targets: deliberately ugly, no abstractions — keep the vulnerability
  visible in the source.

## What we won't accept

- Real exploits aimed at non-CTF targets.
- Anti-features: hidden telemetry, ads, mandatory accounts.
- Dependency creep — adding a 50MB npm package to solve a 10-line problem.

Welcome aboard.
