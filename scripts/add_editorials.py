#!/usr/bin/env python3
"""Append editorial markdown to each exercise + challenge YAML if missing.

Editorials are tailored per problem id. Keep terse but useful: walk through approach,
canonical solution, common mistakes, pitfalls.
"""
import os, sys, pathlib

ROOT = pathlib.Path(__file__).parent.parent / 'content'

EDITORIALS = {
    # ── Foundations ──
    'ex-select-all': """## Approach
`SELECT *` returns every column. `FROM employees` selects the table. No filter or sort needed.

```sql
SELECT * FROM employees;
```

## Why
The asterisk is a wildcard for "all columns in declared order". Result row count = total rows in the table.

## Common mistakes
- Adding a `WHERE` clause — restricts rows, fails the row_count check.
- Selecting columns explicitly but omitting one — fails the required_columns check.

## In production
Avoid `SELECT *`. Name columns explicitly so downstream consumers don't break when a column is added or reordered.
""",
    'ex-project-columns': """## Approach
List only the columns you want, comma-separated, after `SELECT`.

```sql
SELECT name, salary FROM employees;
```

## Why
Projection is one of the cheapest operations — the database returns only the bytes you asked for. Wider rows mean more I/O.

## Common mistakes
- `SELECT name salary` (no comma) — Postgres treats `salary` as an alias for `name`. Always comma-separate.
- Forgetting to alias derived columns: `salary*12` will show up as `?column?`.
""",
    'ex-distinct': """## Approach
`SELECT DISTINCT col` collapses duplicate values in `col`.

```sql
SELECT DISTINCT dept_id FROM employees ORDER BY dept_id;
```

## Why
`DISTINCT` is implemented as a sort+dedupe (or hash agg). Cheap on small data, can be slow on huge tables without an index — usually rewrite as `GROUP BY` or `SELECT ... FROM ... WHERE ... LIMIT 1` per group.

## Common mistakes
- `SELECT DISTINCT dept_id, salary` ≠ "distinct dept_ids". It dedupes the *pair* — usually not what you want.
- Forgetting `ORDER BY` — DISTINCT does not guarantee a sort.
""",
    'ex-where': """## Approach
`WHERE` filters rows *before* aggregation, sort, and limit.

```sql
SELECT * FROM employees WHERE salary > 80000;
```

## Why
The planner pushes WHERE filters down into the storage layer when possible (e.g. index seek) — much faster than scanning everything and filtering in memory.

## Common mistakes
- `=` for ranges (`salary = 80000`) returns only exact matches. Use `>=`, `>`, `BETWEEN` for ranges.
- Comparing to `NULL` with `=`: always returns NULL (falsy). Use `IS NULL` / `IS NOT NULL`.
""",
    'ex-in-like': """## Approach
Combine `IN (...)` for discrete value sets with `LIKE 'A%'` for prefix matches.

```sql
SELECT name, dept_id FROM employees
WHERE dept_id IN (1, 3)
  AND (name LIKE 'A%' OR name LIKE 'C%' OR name LIKE 'F%' OR name LIKE 'G%')
ORDER BY name;
```

## Why
`IN` is just sugar for chained `OR =` — semantically identical. `LIKE` supports `%` (any chars) and `_` (one char).

## Common mistakes
- `name LIKE 'a%'` — `LIKE` is case-sensitive in Postgres. Use `ILIKE` for case-insensitive.
- Anchoring at both ends: `LIKE '%foo%'` cannot use a B-tree index. Use `pg_trgm` GIN index for fast contains-search.
""",
    'ex-orderby': """## Approach
`ORDER BY salary DESC` sorts high → low. Add `, name ASC` to break ties deterministically.

```sql
SELECT name, salary FROM employees ORDER BY salary DESC;
```

## Why
Without `ORDER BY`, row order is undefined — the planner is free to return rows in any sequence. Tests that rely on order will be flaky.

## Common mistakes
- Forgetting `DESC` — default is `ASC`.
- Sorting on an aliased column not in the SELECT list — fine in Postgres, errors in MySQL with `ONLY_FULL_GROUP_BY`.
- NULL position: Postgres sorts NULLs *last* for ASC by default. Use `NULLS FIRST` / `NULLS LAST` to override.
""",
    'ex-limit': """## Approach
Sort first, then `LIMIT N` keeps the first N rows.

```sql
SELECT name, salary FROM employees ORDER BY salary DESC LIMIT 3;
```

## Why
`LIMIT` is applied last in query execution (after sort). Combine with `OFFSET` for pagination, though offset gets slow for large pages — prefer keyset pagination (`WHERE id > last_seen_id`).

## Common mistakes
- `LIMIT 3` without `ORDER BY` — returns *some* 3 rows, not the top 3.
""",
    'ex-null': """## Approach
`IS NULL` is the only correct way to test for NULL.

```sql
SELECT name, salary FROM employees WHERE manager_id IS NULL;
```

## Why
SQL's three-valued logic: `NULL = NULL` returns NULL (not true). `WHERE` keeps only `TRUE` rows, so `= NULL` always filters everything out.

## Common mistakes
- `WHERE manager_id = NULL` — returns 0 rows always.
- `WHERE NOT (manager_id = 5)` — does not include nulls! Use `manager_id != 5 OR manager_id IS NULL`.
""",
    # ── Aggregation ──
    'ex-aggregates': """## Approach
Stack multiple aggregates in one SELECT, alias each.

```sql
SELECT
  COUNT(*)::INT AS total_employees,
  ROUND(AVG(salary), 2) AS avg_salary,
  MAX(salary) AS max_salary,
  MIN(salary) AS min_salary
FROM employees;
```

## Why
Aggregates collapse the result to one row (unless GROUP BY is present). `COUNT(*)` counts rows; `COUNT(col)` counts non-NULL values in `col`.

## Common mistakes
- `COUNT(*)` returns `bigint` in Postgres → `::INT` cast keeps the JSON serializer happy.
- Averaging nullable columns: the denominator is non-NULL count, not row count.
""",
    'ex-groupby': """## Approach
JOIN, then GROUP BY the department name and COUNT.

```sql
SELECT d.name AS department, COUNT(*)::INT AS headcount
FROM employees e JOIN departments d ON e.dept_id = d.id
GROUP BY d.name ORDER BY d.name;
```

## Why
GROUP BY collapses rows that share a key into a single output row. Every column in SELECT must be either in GROUP BY or inside an aggregate.

## Common mistakes
- Selecting an ungrouped, non-aggregated column → Postgres errors with "must appear in the GROUP BY clause".
- Counting on the join side: `COUNT(d.id)` and `COUNT(*)` are the same here, but `COUNT(e.id)` after a LEFT JOIN gives a different answer than `COUNT(*)`.
""",
    'ex-groupby-multi': """## Approach
GROUP BY *two* columns yields one row per (user_id, status) pair.

```sql
SELECT user_id, status, COUNT(*)::INT AS order_count
FROM orders
GROUP BY user_id, status
ORDER BY user_id, status;
```

## Why
Same as single-column GROUP BY: every output row corresponds to a unique combination of grouping keys.

## Common mistakes
- Mixing aggregated and non-aggregated columns — every non-aggregate column needs to be in GROUP BY.
""",
    'ex-having': """## Approach
`HAVING` filters *after* grouping, when the predicate uses an aggregate.

```sql
SELECT d.name, ROUND(AVG(e.salary), 2) AS avg_salary
FROM employees e JOIN departments d ON e.dept_id = d.id
GROUP BY d.name
HAVING AVG(e.salary) > 85000
ORDER BY avg_salary DESC;
```

## Why
- `WHERE` runs before GROUP BY → filters rows.
- `HAVING` runs after → filters groups.

You cannot put an aggregate in `WHERE` (it doesn't exist yet at that stage).

## Common mistakes
- Using `WHERE AVG(salary) > 85000` — syntax error.
- Filtering with `HAVING d.name = 'X'` when `WHERE` would also work — `WHERE` is faster (smaller groups to aggregate).
""",
    'ex-count-distinct': """## Approach
`COUNT(DISTINCT col)` counts unique non-NULL values.

```sql
SELECT COUNT(DISTINCT user_id)::INT AS unique_buyers FROM orders;
```

## Why
Equivalent to `(SELECT COUNT(*) FROM (SELECT DISTINCT user_id FROM orders) sub)` but much more concise.

## Common mistakes
- `COUNT(DISTINCT user_id, product_id)` is not valid in Postgres — use `COUNT(DISTINCT (user_id, product_id))` instead (composite type).
- For huge tables, `COUNT(DISTINCT)` is expensive; consider `HyperLogLog` (`approx_count_distinct` via extensions) for billion-row analytics.
""",
    # ── Joins ──
    'ex-join': """## Approach
`INNER JOIN` returns rows where the ON condition matches in *both* tables.

```sql
SELECT e.name, d.name AS department, e.salary
FROM employees e
INNER JOIN departments d ON e.dept_id = d.id
ORDER BY d.name, e.name;
```

## Why
Aliases (`e`, `d`) keep the SELECT readable when both tables have columns with the same name (`name` in this case).

## Common mistakes
- Forgetting `ON` — Postgres errors. MySQL would do a cross join silently.
- Using `WHERE e.dept_id = d.id` instead of `ON`. Works for INNER joins; breaks LEFT/RIGHT joins subtly.
""",
    'ex-left-join': """## Approach
LEFT JOIN keeps all rows from the left table, NULL-filling unmatched right rows. Filter `WHERE right.pk IS NULL` to find "left rows with no match."

```sql
SELECT d.name AS department
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;
```

## Why
The "anti-join" pattern. Postgres has dedicated `EXCEPT` and `NOT EXISTS` syntax that often optimizes better — measure both.

## Common mistakes
- Putting the right-side filter in WHERE instead of ON: `LEFT JOIN ... WHERE e.salary > 50000` filters out unmatched (NULL salary) rows, turning the LEFT into an INNER.
""",
    'ex-multi-join': """## Approach
Chain JOINs. Each subsequent JOIN can reference any table already in scope.

```sql
SELECT u.username, p.name AS product, o.quantity, o.total
FROM orders o
JOIN users u    ON o.user_id    = u.id
JOIN products p ON o.product_id = p.id
ORDER BY o.total DESC;
```

## Why
Postgres' planner reorders joins based on statistics — write the joins in the logical reading order; let the planner pick execution order.

## Common mistakes
- N+1 in application code: doing one query per order to fetch user + product. Always pull related data in one JOIN.
""",
    'ex-self-join': """## Approach
Alias the same table twice. One alias is "the employee", the other is "their manager".

```sql
SELECT e.name AS employee, m.name AS manager
FROM employees e
JOIN employees m ON e.manager_id = m.id
ORDER BY e.name;
```

## Why
Self-joins traverse hierarchies one level at a time. For multi-level hierarchies (find all reports up to N levels), use a recursive CTE.

## Common mistakes
- Forgetting the alias and getting "column reference is ambiguous".
- Using INNER JOIN when you want to keep top-level employees (manager_id IS NULL): use LEFT JOIN.
""",
    'ex-join-aggregate': """## Approach
JOIN brings rows together; GROUP BY collapses; SUM aggregates.

```sql
SELECT p.category, SUM(o.total) AS revenue
FROM orders o JOIN products p ON o.product_id = p.id
GROUP BY p.category
ORDER BY revenue DESC;
```

## Why
The classic "fan-out then collapse" pattern. The JOIN multiplies rows; GROUP BY brings them back to one row per group.

## Common mistakes
- Double-counting after multi-table joins. Use `SUM(DISTINCT order_id * total)` or restructure as a CTE if you joined more tables than you needed.
""",
    # ── Conditional / sets / strings / dates ──
    'ex-case-agg': """## Approach
Wrap each conditional inside SUM. The "1" sums to the count; "0" contributes nothing.

```sql
SELECT
  SUM(CASE WHEN status='delivered' THEN 1 ELSE 0 END)::INT AS delivered,
  SUM(CASE WHEN status='shipped'   THEN 1 ELSE 0 END)::INT AS shipped,
  SUM(CASE WHEN status='pending'   THEN 1 ELSE 0 END)::INT AS pending
FROM orders;
```

## Why
Pivots N rows into N columns in a single scan — much faster than running 3 separate queries.

## Cleaner in Postgres
```sql
COUNT(*) FILTER (WHERE status='delivered') AS delivered
```
Same semantics, less typing. See the FILTER lesson.
""",
    'ex-union': """## Approach
`UNION ALL` stacks result sets. Same column count, compatible types.

```sql
SELECT name AS contact, 'employee' AS kind FROM employees
UNION ALL
SELECT username AS contact, 'customer' AS kind FROM users
ORDER BY kind, contact;
```

## Why
`UNION` (no ALL) dedupes — costs an extra sort. `UNION ALL` doesn't. **Always prefer UNION ALL** unless you actually need dedupe.

## Common mistakes
- Column count mismatch → error.
- Type mismatch (text vs int) → Postgres tries to coerce; fails if it can't.
""",
    'ex-strings': """## Approach
`SPLIT_PART(s, delim, n)` returns the n-th part.

```sql
SELECT username, SPLIT_PART(email, '@', 2) AS domain
FROM users ORDER BY domain, username;
```

## Why
Postgres has rich string functions: `SUBSTRING`, `POSITION`, `LEFT`, `RIGHT`, `REGEXP_REPLACE`, `STRING_TO_ARRAY`. `SPLIT_PART` is shorthand for the common "give me the n-th piece" need.

## Common mistakes
- `SPLIT_PART(email, '@', 1)` returns the local part, not the domain. Index 2 is correct.
""",
    'ex-dates': """## Approach
`EXTRACT(YEAR FROM date_col)` pulls a calendar component. Group by it.

```sql
SELECT EXTRACT(YEAR FROM hire_date)::INT AS hire_year, COUNT(*)::INT AS headcount
FROM employees GROUP BY hire_year ORDER BY hire_year;
```

## Why
Functions on grouping columns must produce the same value for rows that should group together. EXTRACT is deterministic.

## Common mistakes
- `GROUP BY hire_date` instead of `EXTRACT(YEAR FROM hire_date)` → one group per distinct date, not per year.
- Forgetting the cast: EXTRACT returns `double precision`, often surfaced as `2020` rendered as `2020.0`. Cast to INT.
""",
    # ── Subqueries ──
    'ex-subquery': """## Approach
Compute the company-wide AVG in a scalar subquery, compare each row's salary to it.

```sql
SELECT name, salary FROM employees
WHERE salary > (SELECT AVG(salary) FROM employees)
ORDER BY salary DESC;
```

## Why
A scalar subquery returns one row, one column. The planner often materializes it once and reuses the result.

## Common mistakes
- Putting an aggregate in WHERE directly: `WHERE salary > AVG(salary)` — error. Aggregates need GROUP BY or a subquery.
- Re-running the subquery per row when it could be hoisted — Postgres usually does this for you, but other DBs may not. Use a CTE to force a single evaluation if needed.
""",
    'ex-exists': """## Approach
`EXISTS (subquery)` is true if the subquery returns at least one row.

```sql
SELECT u.username FROM users u
WHERE EXISTS (SELECT 1 FROM orders o WHERE o.user_id = u.id)
ORDER BY u.username;
```

## Why
Often **faster** than `IN (subquery)` because EXISTS short-circuits — it stops at the first matching row per outer row.

## Common mistakes
- `EXISTS (SELECT * FROM …)` works but `SELECT 1` makes intent clear — you only care if a row exists, not what's in it.
- `NOT EXISTS` for anti-joins is usually faster than `NOT IN`, especially when the subquery returns NULLs (which break NOT IN).
""",
    'ex-correlated': """## Approach
Find the max salary that is strictly less than the overall max.

```sql
SELECT MAX(salary) AS second_highest
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

## Why
Simple, fast, handles ties correctly (returns the second *distinct* salary).

## Alternative
```sql
SELECT DISTINCT salary FROM employees
ORDER BY salary DESC OFFSET 1 LIMIT 1;
```

## Common mistakes
- `ORDER BY salary DESC LIMIT 1 OFFSET 1` without DISTINCT — returns the *second row* (could be a tie at first place).
""",
    # ── Window ──
    'ex-window': """## Approach
`RANK() OVER (PARTITION BY dept ORDER BY salary DESC)` resets per dept, ties get the same rank.

```sql
SELECT e.name, d.name AS department, e.salary,
  RANK() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC)::INT AS dept_rank
FROM employees e JOIN departments d ON e.dept_id = d.id
ORDER BY d.name, dept_rank;
```

## Why
Unlike GROUP BY, window functions **don't collapse rows** — every input row gets a computed column.

## Ranking variants
- `ROW_NUMBER()`: 1, 2, 3, 4, 5 (no ties).
- `RANK()`: 1, 2, 2, 4, 5 (gaps after ties).
- `DENSE_RANK()`: 1, 2, 2, 3, 4 (no gaps).
""",
    'ex-topn': """## Approach
Window functions can't appear in WHERE — wrap in a CTE, then filter on the rank.

```sql
WITH ranked AS (
  SELECT d.name AS department, e.name, e.salary,
    ROW_NUMBER() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rn
  FROM employees e JOIN departments d ON e.dept_id = d.id
)
SELECT department, name, salary FROM ranked WHERE rn = 1
ORDER BY department;
```

## Why
ROW_NUMBER guarantees one row per group even when salaries tie — pick one arbitrarily. For "top N including ties", use RANK.
""",
    'ex-lag-lead': """## Approach
`LAG(col) OVER (ORDER BY x)` returns `col` from the previous row in `x` order.

```sql
SELECT name, hire_date, salary,
       salary - LAG(salary) OVER (ORDER BY hire_date) AS diff_from_prev
FROM employees ORDER BY hire_date;
```

## Why
LAG / LEAD avoid self-joins for "previous / next row" comparisons. Essential for time-series analytics.

## Common mistakes
- First row's LAG is NULL — diff_from_prev is NULL there. Wrap with `COALESCE(diff_from_prev, 0)` if you want zero.
""",
    'ex-running-total': """## Approach
`SUM(col) OVER (ORDER BY x)` returns the cumulative sum up to the current row.

```sql
SELECT id, created_at, total,
       SUM(total) OVER (ORDER BY created_at) AS running_total
FROM orders ORDER BY created_at, id;
```

## Why
The default window frame is `RANGE UNBOUNDED PRECEDING` — all rows from the start up to current. Explicit framing (`ROWS BETWEEN 6 PRECEDING AND CURRENT ROW`) gives moving averages.

## Common mistakes
- Ties in `created_at` may roll multiple rows together. Add a tiebreaker: `ORDER BY created_at, id`.
""",
    'ex-cte-pipeline': """## Approach
CTE computes per-user totals; outer query LEFT JOINs to users so zero-order customers still appear.

```sql
WITH user_totals AS (
  SELECT user_id, SUM(total) AS lifetime_value
  FROM orders GROUP BY user_id
)
SELECT u.username, COALESCE(ut.lifetime_value, 0)::NUMERIC AS lifetime_value
FROM users u
LEFT JOIN user_totals ut ON ut.user_id = u.id
ORDER BY lifetime_value DESC, u.username;
```

## Why
CTEs make multi-step pipelines readable. Each `WITH` block is a labeled intermediate result.

## Postgres-specific
Pre-PG12 CTEs were optimization fences (never inlined). PG12+ inlines them when non-recursive + used once. Use `WITH name AS MATERIALIZED (...)` to force the old behavior.
""",
    'ex-recursive-cte': """## Approach
Anchor on top-level employees, then recursively add their direct reports.

```sql
WITH RECURSIVE org AS (
  SELECT id, name, 1 AS level FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT e.id, e.name, o.level + 1 FROM employees e JOIN org o ON e.manager_id = o.id
)
SELECT name, level FROM org ORDER BY level, name;
```

## Why
The anchor (`SELECT ... WHERE manager_id IS NULL`) seeds the result. The recursive part (`UNION ALL SELECT ... JOIN org`) keeps growing until no new rows appear.

## Common mistakes
- Forgetting `RECURSIVE` keyword → error.
- Using `UNION` instead of `UNION ALL` → dedupes each step, can hide bugs and slows things down.
- Infinite recursion if your data has cycles — guard with `WHERE NOT visited` or `LIMIT depth`.
""",
    # ── Postgres extensions ──
    'ex-distinct-on': """## Approach
`DISTINCT ON (col)` keeps the first row per `col` value, as defined by `ORDER BY`.

```sql
SELECT DISTINCT ON (dept_id) dept_id, name, salary
FROM employees
ORDER BY dept_id, salary DESC;
```

## Why
Postgres-specific. Equivalent to `ROW_NUMBER() OVER (PARTITION BY ... ORDER BY ...) = 1` but more concise.

## Common mistakes
- The leading ORDER BY columns must match the DISTINCT ON columns; otherwise the result is non-deterministic.
""",
    'ex-coalesce': """## Approach
`COALESCE(col, fallback)` returns the first non-null argument.

```sql
SELECT name, COALESCE(manager_id, -1)::INT AS manager_id
FROM employees ORDER BY id;
```

## Why
NULL propagation can hide real values in reports. COALESCE makes the absence explicit.

## Variants
- `NULLIF(a, b)` returns NULL if `a = b`, else `a`. Inverse of COALESCE.
- `COALESCE(a, b, c, ...)` chains — useful for "first match wins" fallback chains.
""",
    'ex-filter-clause': """## Approach
`FILTER (WHERE ...)` is a per-aggregate filter — like CASE-inside-SUM but cleaner.

```sql
SELECT
  COUNT(*) FILTER (WHERE status='delivered')::INT AS delivered,
  COUNT(*) FILTER (WHERE status='pending')::INT   AS pending
FROM orders;
```

## Why
Postgres-specific (also SQL:2003 standard). Lets you pivot without nesting CASE expressions inside SUM/COUNT.
""",
    'ex-array-agg': """## Approach
`array_agg(expr ORDER BY expr)` collects values into a Postgres array.

```sql
SELECT d.name AS department, array_agg(e.name ORDER BY e.name) AS members
FROM departments d JOIN employees e ON e.dept_id = d.id
GROUP BY d.name ORDER BY d.name;
```

## Why
Array aggregation lets you collapse one-to-many into a single column. Useful for tags, member lists, audit trails.

## Common mistakes
- `array_agg(name)` without ORDER BY — order is non-deterministic.
- Returning arrays to the application: drivers usually map to lists, but verify your client's behavior.
""",
    'ex-string-agg': """## Approach
`string_agg(col, sep ORDER BY col)` concatenates values with a separator.

```sql
SELECT d.name AS department, string_agg(e.name, ', ' ORDER BY e.name) AS members
FROM departments d JOIN employees e ON e.dept_id = d.id
GROUP BY d.name ORDER BY d.name;
```

## Why
The text equivalent of `array_agg`. Equivalent in MySQL: `GROUP_CONCAT`.

## Pitfalls
- For very large groups, the concatenated string can hit memory limits. Stream via array_agg + later flattening if needed.
""",
    'ex-percentile': """## Approach
`percentile_cont(0.5) WITHIN GROUP (ORDER BY col)` returns the median (linearly interpolated).

```sql
SELECT percentile_cont(0.5) WITHIN GROUP (ORDER BY salary)::NUMERIC AS median_salary
FROM employees;
```

## Why
SQL has no built-in MEDIAN; percentile_cont with 0.5 is the canonical approximation.

## Variants
- `percentile_disc(0.5)` returns an actual row value, not interpolated.
- Pass an array: `percentile_cont(ARRAY[0.25, 0.5, 0.75])` returns quartiles.
""",
    'ex-pivot': """## Approach
Use FILTER (or CASE+SUM) once per category — one column per output column.

```sql
SELECT
  COUNT(*) FILTER (WHERE d.name='Engineering')::INT AS engineering,
  COUNT(*) FILTER (WHERE d.name='Marketing')::INT   AS marketing,
  COUNT(*) FILTER (WHERE d.name='Finance')::INT     AS finance
FROM employees e JOIN departments d ON e.dept_id = d.id;
```

## Why
Postgres has no native PIVOT syntax (unlike MSSQL/Oracle). This is the idiomatic workaround.

## Dynamic pivots
For unknown column sets, use the `tablefunc` extension's `crosstab()` function or generate the SQL at the application layer.
""",
    'ex-perf-index-explain': """## Approach
`EXPLAIN` prints the planner's chosen execution plan. `(FORMAT JSON)` gives machine-readable output.

```sql
EXPLAIN (FORMAT JSON) SELECT * FROM employees WHERE salary > 80000;
```

## Why
For a 7-row table, the planner picks a Sequential Scan — building an index would be wasteful. The cost would exceed the savings.

## When to use indexes
- Selectivity: an index helps when the filter returns a small fraction (~5% or less) of the table.
- Sort: an index can satisfy ORDER BY without an explicit sort step.
- Joins: indexes on join columns enable nested-loop joins.

## Read the plan
- `Seq Scan`: full table scan.
- `Index Scan`: index lookup + heap fetch.
- `Index Only Scan`: index alone covers all needed columns (great).
- `Bitmap Heap Scan`: bulk lookup via bitmap, then heap fetch.
""",
    'ex-json-build': """## Approach
`json_build_object(key1, val1, key2, val2, ...)` builds a JSON object inline.

```sql
SELECT json_build_object('name', e.name, 'department', d.name, 'salary', e.salary) AS profile
FROM employees e JOIN departments d ON e.dept_id = d.id
ORDER BY e.id;
```

## Why
Lets the database shape your API response. Often faster than building the JSON in application code, especially when the app needs to issue many small queries otherwise.

## Variants
- `jsonb_build_object` — binary JSON; slightly slower to build, much faster to index/query.
- `to_jsonb(row)` — converts a row to a JSON object using column names as keys.
""",
    'ex-dml-update': """## Approach
Two statements: UPDATE then SELECT. Multi-statement is supported in the sandbox.

```sql
UPDATE employees SET salary = (salary * 1.1)::INT WHERE dept_id = 3;
SELECT name, salary FROM employees WHERE dept_id = 3 ORDER BY name;
```

## Why
- The UPDATE doesn't return rows; the second SELECT shows the result.
- `(salary * 1.1)::INT` casts back to INT — the playground table's salary column is INT.

## Common mistakes
- Forgetting WHERE → updates **every** row. Always test with a SELECT first.
- Updating in place is permanent (until Reset DB) — the playground self-heals if you drop a table, but it doesn't roll back data changes.
""",
    'ex-dml-insert': """## Approach
INSERT with a SELECT subquery picks a fresh id; the WHERE NOT EXISTS guards against duplicate inserts.

```sql
INSERT INTO departments (id, name, budget, location)
SELECT (SELECT COALESCE(MAX(id),0)+1 FROM departments), 'Operations', 250000, 'Boston'
WHERE NOT EXISTS (SELECT 1 FROM departments WHERE name='Operations');
SELECT id, name, budget, location FROM departments ORDER BY id;
```

## Why
The WHERE NOT EXISTS makes the INSERT idempotent — running it twice doesn't create duplicates.

## Cleaner with constraints
In production, declare a UNIQUE constraint on `name` and use `ON CONFLICT DO NOTHING` — the database handles the dedupe.
""",
    'ex-ddl-create': """## Approach
Three statements: CREATE, INSERT, SELECT.

```sql
CREATE TABLE IF NOT EXISTS signups (
  id SERIAL PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  signed_at TIMESTAMP DEFAULT now()
);
INSERT INTO signups (email) VALUES ('hello@sqlab.io') ON CONFLICT DO NOTHING;
SELECT email FROM signups ORDER BY id;
```

## Why
- `IF NOT EXISTS` makes the CREATE idempotent.
- `SERIAL` is shorthand for `INTEGER GENERATED BY DEFAULT AS IDENTITY` — auto-incrementing primary key.
- `ON CONFLICT DO NOTHING` skips the insert if the email already exists.

## DDL pitfalls
- DDL inside a transaction is mostly safe in Postgres (it's transactional), but heavy schema changes can lock tables. Use `ALTER TABLE ... NOT VALID` + `VALIDATE CONSTRAINT` for safe online migrations.
""",
    'ex-cte-employee-tree': """## Approach
Recursive CTE: anchor on each top-level employee, walk down through their reports.

```sql
WITH RECURSIVE tree AS (
  SELECT id, name AS manager, id AS sub FROM employees WHERE manager_id IS NULL
  UNION ALL
  SELECT t.id, t.manager, e.id FROM employees e JOIN tree t ON e.manager_id = t.sub
)
SELECT manager, COUNT(*)::INT AS report_count FROM tree GROUP BY manager ORDER BY manager;
```

## Why
Each top-level employee starts their own "tree" anchored at themselves. The recursive part follows manager_id chains downward. GROUP BY collapses to per-root counts.

## Pitfall
Counts include the manager themselves (since they're in their own tree). Adjust with `WHERE sub != id` if you only want subordinates.
""",
    'ex-conditional-rank': """## Approach
Rank in a CTE, then map to a tier with CASE.

```sql
WITH ranked AS (
  SELECT name, salary, RANK() OVER (ORDER BY salary DESC) AS rk FROM employees
)
SELECT name, salary, CASE WHEN rk <= 3 THEN 'top' ELSE 'rest' END AS tier
FROM ranked ORDER BY rk, name;
```

## Why
You can't reference a window function in a WHERE or CASE in the same SELECT — wrap in CTE/subquery first.

## Why RANK and not ROW_NUMBER
RANK handles salary ties — if three people tie at the top, all three are "top". ROW_NUMBER would pick one arbitrarily.
""",
}

# Challenges
EDITORIALS.update({
    'ch-1': """## Approach
Same as the `ex-correlated` exercise.

```sql
SELECT MAX(salary) AS SecondHighestSalary
FROM employees
WHERE salary < (SELECT MAX(salary) FROM employees);
```

## Why
LeetCode often asks this in the form "return NULL if no second highest exists". MAX() of an empty set returns NULL naturally — no special case needed.
""",
    'ch-2': """## Approach
Filter where `manager_id IS NULL`.

```sql
SELECT name, salary FROM employees WHERE manager_id IS NULL;
```

## Why
NULL has its own predicate (`IS NULL`) because `= NULL` always returns NULL (falsy).
""",
    'ch-3': """## Approach
JOIN, GROUP BY department, SUM + AVG.

```sql
SELECT d.name AS department, SUM(e.salary) AS total_salary, ROUND(AVG(e.salary), 2) AS avg_salary
FROM employees e JOIN departments d ON e.dept_id = d.id
GROUP BY d.name ORDER BY total_salary DESC;
```

## Why
Multiple aggregates over the same GROUP BY come "for free" — one pass through the data.
""",
    'ch-4': """## Approach
Self-join the employees table; one alias is the employee, the other their manager.

```sql
SELECT e.name AS employee_name, m.name AS manager_name
FROM employees e JOIN employees m ON e.manager_id = m.id
ORDER BY employee_name;
```

## Why
Two aliases let you treat one physical table as two logical ones.
""",
    'ch-5': """## Approach
LEFT JOIN + WHERE IS NULL = anti-join.

```sql
SELECT d.name AS department
FROM departments d
LEFT JOIN employees e ON e.dept_id = d.id
WHERE e.id IS NULL;
```

## Why
Three idioms for the same intent: `LEFT JOIN ... WHERE x IS NULL`, `NOT EXISTS`, `EXCEPT`. The planner usually picks the same plan; readability dictates which to use.
""",
    'ch-6': """## Approach
Correlated subquery filters each product against the max price *in its own category*.

```sql
SELECT p.category, p.name, p.price
FROM products p
WHERE p.price = (SELECT MAX(p2.price) FROM products p2 WHERE p2.category = p.category)
ORDER BY p.category;
```

## Alternative — window function
```sql
WITH ranked AS (
  SELECT category, name, price, RANK() OVER (PARTITION BY category ORDER BY price DESC) AS rk
  FROM products
)
SELECT category, name, price FROM ranked WHERE rk = 1;
```

## Why
Window often outperforms correlated subqueries on large data — one scan vs N.
""",
    'ch-7': """## Approach
GROUP BY status, SUM(total).

```sql
SELECT status, SUM(total) AS revenue
FROM orders GROUP BY status ORDER BY revenue DESC;
```

## Why
Single-column aggregation, sorted output. Foundational reporting pattern.
""",
    'ch-8': """## Approach
JOIN, GROUP BY user, HAVING count >= 2.

```sql
SELECT u.username, ROUND(AVG(o.total), 2) AS avg_order_value
FROM users u JOIN orders o ON o.user_id = u.id
GROUP BY u.username
HAVING COUNT(*) >= 2
ORDER BY avg_order_value DESC;
```

## Why
HAVING runs after GROUP BY → can filter on aggregates. WHERE cannot.
""",
    'ch-9': """## Approach
LEFT JOIN + IS NULL anti-join.

```sql
SELECT p.name, p.price
FROM products p
LEFT JOIN orders o ON o.product_id = p.id
WHERE o.id IS NULL
ORDER BY p.name;
```

## Why
"Find rows in A with no match in B" → LEFT JOIN A to B, filter where B's key is NULL.
""",
    'ch-10': """## Approach
Window functions in a CTE, then filter rn = 1.

```sql
WITH ranked AS (
  SELECT d.name AS department, e.name AS employee, e.salary,
         ROW_NUMBER() OVER (PARTITION BY e.dept_id ORDER BY e.salary DESC) AS rn
  FROM employees e JOIN departments d ON e.dept_id = d.id
)
SELECT department, employee, salary FROM ranked WHERE rn = 1 ORDER BY department;
```

## Why
You can't filter on a window function in the same SELECT — wrap in CTE first. Use RANK if you want all ties.
""",
    'ch-11': """## Approach
GROUP BY username, HAVING distinct product count = total products.

```sql
SELECT u.username
FROM users u
JOIN orders o ON o.user_id = u.id
GROUP BY u.username
HAVING COUNT(DISTINCT o.product_id) = (SELECT COUNT(*) FROM products);
```

## Why
The "set coverage" pattern — `HAVING COUNT(DISTINCT key) = (subquery COUNT)` means "this group contains every distinct key".

## Edge case
Returns 0 rows when no user has bought all products (the seed data's case).
""",
})


def append_editorial(file_path: pathlib.Path, editorial_md: str) -> bool:
    content = file_path.read_text()
    if 'editorial:' in content:
        return False  # already has one
    # Append at end as a block scalar
    indented = '\n'.join('  ' + line for line in editorial_md.splitlines())
    new_block = f'\neditorial: |\n{indented}\n'
    file_path.write_text(content.rstrip() + '\n' + new_block)
    return True


def main():
    n_added = 0
    n_skipped = 0
    for sub in ['exercises', 'challenges']:
        for f in sorted((ROOT / sub).glob('*.yml')):
            text = f.read_text()
            # Get id from the file
            import re
            m = re.search(r'^id:\s*(\S+)', text, re.MULTILINE)
            if not m:
                continue
            ex_id = m.group(1).strip().strip("'\"")
            ed = EDITORIALS.get(ex_id)
            if not ed:
                print(f'  (no editorial defined for {ex_id})', file=sys.stderr)
                continue
            if append_editorial(f, ed):
                n_added += 1
                print(f'  + {f.name}')
            else:
                n_skipped += 1
    print(f'\nAdded: {n_added}   Skipped (already had editorial): {n_skipped}')


if __name__ == '__main__':
    main()
