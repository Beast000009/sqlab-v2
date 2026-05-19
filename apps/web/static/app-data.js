// ============================================================
// app-data.js — SQLab
// Loads curriculum + data from /api/curriculum at boot.
// Reconstitutes window.{EXERCISES, CHALLENGES, INJECTION_LABS,
// CURRICULUM, THEORY_CONTENT, DB_SCHEMA} matching the original
// hard-coded shapes the React screens expect.
// ============================================================

// ─── SQL SYNTAX HIGHLIGHTER ─────────────────────────────────
window.highlightSQL = function(code) {
  if (!code) return '';
  const KW = new Set([
    'SELECT','FROM','WHERE','AND','OR','NOT','IN','IS','NULL','LIKE','ILIKE',
    'GROUP','BY','ORDER','HAVING','LIMIT','OFFSET','JOIN','LEFT','RIGHT',
    'INNER','OUTER','CROSS','FULL','ON','AS','DISTINCT','UNION','ALL',
    'INTERSECT','EXCEPT','INSERT','INTO','VALUES','UPDATE','SET','DELETE',
    'CREATE','TABLE','DROP','ALTER','WITH','CASE','WHEN','THEN','ELSE','END',
    'OVER','PARTITION','BETWEEN','EXISTS','ASC','DESC','COUNT','SUM','AVG',
    'MAX','MIN','COALESCE','NULLIF','ROUND','FLOOR','CEIL','ABS','TRIM',
    'UPPER','LOWER','LENGTH','CONCAT','ROW_NUMBER','RANK','DENSE_RANK',
    'LAG','LEAD','FIRST_VALUE','LAST_VALUE','NTILE','TOP','IF','USING',
    'RECURSIVE','FILTER','SPLIT_PART','EXTRACT','YEAR','DATE_PART',
  ]);
  const e = s => s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
  const re = /('(?:[^'\\]|\\.)*')|(--.*)|(\/\*[\s\S]*?\*\/)|([A-Za-z_]\w*)|(\d+\.?\d*)|([*,();=<>!+\-\/])|(\n)|( +)|(.)/g;
  const out = []; let m;
  while ((m = re.exec(code)) !== null) {
    const [full,str,lc,bc,word,num,op,,nl,sp,other] = m;
    if (str)        out.push(`<span class="hl-s">${e(str)}</span>`);
    else if (lc||bc) out.push(`<span class="hl-c">${e(full)}</span>`);
    else if (word)  out.push(KW.has(word.toUpperCase()) ? `<span class="hl-k">${e(word.toUpperCase())}</span>` : `<span class="hl-i">${e(word)}</span>`);
    else if (num)   out.push(`<span class="hl-n">${e(num)}</span>`);
    else if (op)    out.push(`<span class="hl-o">${e(op)}</span>`);
    else            out.push(e(full));
  }
  return out.join('');
};

// ─── HTML SANITIZER (allowlist, no deps, offline) ───────────
// Content is operator-authored YAML rendered via marked(); this strips
// script/style/iframe, on* handlers and javascript: URLs as defense-in-depth.
// (Full DOMPurify is wired in once the build pipeline lands.)
window.sanitizeHtml = function(html) {
  if (html == null) return '';
  const doc = new DOMParser().parseFromString(String(html), 'text/html');
  const BAD = new Set(['SCRIPT','STYLE','IFRAME','OBJECT','EMBED','LINK','META','BASE','FORM']);
  const walk = (node) => {
    for (const el of [...node.children]) {
      if (BAD.has(el.tagName)) { el.remove(); continue; }
      for (const attr of [...el.attributes]) {
        const n = attr.name.toLowerCase();
        const v = (attr.value || '').replace(/\s+/g, '').toLowerCase();
        if (n.startsWith('on') || ((n === 'href' || n === 'src' || n === 'xlink:href') && v.startsWith('javascript:'))) {
          el.removeAttribute(attr.name);
        }
      }
      walk(el);
    }
  };
  walk(doc.body);
  return doc.body.innerHTML;
};

// ─── DECLARATIVE VALIDATOR → FUNCTION ───────────────────────
function makeValidator(spec) {
  if (!spec) return () => true;
  return (r) => {
    if (!r.success) return false;
    const n = r.rows.length;
    if (spec.row_count != null && n !== spec.row_count) return false;
    if (spec.row_count_min != null && n < spec.row_count_min) return false;
    if (spec.row_count_max != null && n > spec.row_count_max) return false;
    if (spec.required_columns) {
      const first = r.rows[0] || {};
      const lower = Object.fromEntries(Object.keys(first).map(k => [k.toLowerCase(), true]));
      for (const c of spec.required_columns) {
        if (!lower[c.toLowerCase()]) return false;
      }
    }
    if (spec.descending_numeric) {
      const col = spec.descending_numeric;
      for (let i = 1; i < r.rows.length; i++) {
        if (Number(r.rows[i-1][col]) < Number(r.rows[i][col])) return false;
      }
    }
    if (spec.ascending_numeric) {
      const col = spec.ascending_numeric;
      for (let i = 1; i < r.rows.length; i++) {
        if (Number(r.rows[i-1][col]) > Number(r.rows[i][col])) return false;
      }
    }
    return true;
  };
}

// ─── VALIDATION EXPLAINER → SPECIFIC LEARNER FEEDBACK ───────
// Turns the boolean validator into concrete, teachable reasons
// so a wrong answer says *why*, not just "N rows returned".
window.explainValidation = function(spec, r) {
  if (!spec || !r || !r.success) return [];
  const reasons = [];
  const n = r.rows.length;

  if (spec.row_count != null && n !== spec.row_count)
    reasons.push(`Expected ${spec.row_count} row${spec.row_count === 1 ? '' : 's'} — your query returned ${n}.`);
  if (spec.row_count_min != null && n < spec.row_count_min)
    reasons.push(`Expected at least ${spec.row_count_min} rows — your query returned ${n}.`);
  if (spec.row_count_max != null && n > spec.row_count_max)
    reasons.push(`Expected at most ${spec.row_count_max} rows — your query returned ${n}.`);

  if (spec.required_columns) {
    const first = r.rows[0] || {};
    const have = Object.keys(first);
    const lower = Object.fromEntries(have.map(k => [k.toLowerCase(), true]));
    for (const c of spec.required_columns) {
      if (!lower[c.toLowerCase()])
        reasons.push(`Missing column "${c}". Your result has: ${have.length ? have.join(', ') : '(no columns)'}.`);
    }
  }

  const orderCheck = (col, dir) => {
    if (r.rows.length === 0) return;
    if (!(col in (r.rows[0] || {}))) {
      reasons.push(`Column "${col}" not found in results — cannot verify ordering. Check your column names.`);
      return;
    }
    for (let i = 1; i < r.rows.length; i++) {
      const prev = Number(r.rows[i - 1][col]);
      const cur = Number(r.rows[i][col]);
      if (isNaN(prev) || isNaN(cur)) continue;
      const bad = dir === 'desc' ? prev < cur : prev > cur;
      if (bad) {
        reasons.push(
          `Results must be ordered by ${col} ${dir === 'desc' ? 'descending' : 'ascending'}, ` +
          `but row ${i} (${r.rows[i - 1][col]}) and row ${i + 1} (${r.rows[i][col]}) are out of order. ` +
          `Add ORDER BY ${col} ${dir === 'desc' ? 'DESC' : 'ASC'}.`
        );
        return;
      }
    }
  };
  if (spec.descending_numeric) orderCheck(spec.descending_numeric, 'desc');
  if (spec.ascending_numeric) orderCheck(spec.ascending_numeric, 'asc');

  return reasons;
};

function makeDetector(expr) {
  if (!expr) return () => false;
  try {
    // eslint-disable-next-line no-new-func
    const fn = new Function('vals', `return ${expr}`);
    return (vals) => { try { return !!fn(vals); } catch(e) { return false; } };
  } catch (e) {
    console.warn('[SQLab] bad detectExpr:', expr, e);
    return () => false;
  }
}

// ─── FRIENDLY SQL ERROR MESSAGES (shared) ───────────────────
// Single source of truth — used by ExerciseLab + Sandbox + labs.
window.friendlySqlError = function(err) {
  if (!err) return 'Unknown error';
  const m = String(err).toLowerCase();
  if (/relation\s+"[^"]+"\s+does not exist/.test(m) || m.includes("table doesn't exist") || m.includes('no such table') || (m.includes('is not defined') && m.includes('table')))
    return 'Table not found. Available tables: employees, departments, users, products, orders';
  if (/column\s+"[^"]+"\s+does not exist/.test(m) || (m.includes('column') && (m.includes('not found') || m.includes('unknown') || m.includes('undefined'))))
    return 'Column not found — check spelling. When joining tables, qualify columns with the alias (e.g. e.name, d.name).';
  if (/syntax error/.test(m) || m.includes('parse error') || m.includes('unexpected'))
    return 'Syntax error — check for: missing commas, unclosed quotes, typos in keywords, or a missing semicolon.';
  if (m.includes('ambiguous'))
    return 'Ambiguous column name — qualify with a table alias (e.g. e.salary instead of salary).';
  if (m.includes('division by zero'))
    return 'Division by zero — check your denominator. Wrap with NULLIF(..., 0) to avoid this.';
  if (/missing from-clause/.test(m))
    return 'Table alias used in SELECT/WHERE but not declared in FROM. Add it via JOIN or to your FROM clause.';
  if (m.includes('must appear in the group by clause') || m.includes('aggregate function calls cannot be nested'))
    return 'Every non-aggregated column in SELECT must appear in GROUP BY.';
  if (m.includes('permission denied'))
    return 'Permission denied — that statement is not allowed in the sandbox.';
  if (m.includes('statement timeout') || m.includes('canceling statement'))
    return 'Query took longer than 2 seconds and was cancelled. Try narrowing your WHERE clause.';
  return String(err);
};

// ─── REAL POSTGRES SQL ENGINE (via /api) ────────────────────
window.sqlEngine = {
  async execute(query, dialect) {
    if (!query || !query.trim()) {
      return { success:false, error:'Empty query', rows:[], columns:[], rowCount:0, ms:0 };
    }
    try {
      const t0 = performance.now();
      const res = await fetch('/api/sandbox/execute', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ sql: query.trim(), dialect: dialect || 'postgres' }),
      });
      const data = await res.json();
      const ms = Math.round(performance.now() - t0);
      if (!data.success) {
        return { success:false, error:data.error || 'Query failed', rows:[], columns:[], rowCount:0, ms };
      }
      const rows = (data.rows || []).map(arr => {
        const obj = {};
        (data.columns || []).forEach((c, i) => { obj[c] = arr[i]; });
        return obj;
      });
      return { success:true, rows, columns:data.columns || [], rowCount: data.rowCount ?? rows.length, ms };
    } catch (err) {
      return { success:false, error: err.message || String(err), rows:[], columns:[], rowCount:0, ms:0 };
    }
  },
  async explain(query, opts) {
    const o = opts || {};
    if (!query || !query.trim()) {
      return { success:false, error:'Empty query', plan:'' };
    }
    try {
      const r = await fetch('/api/explain', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ sql: query.trim(), analyze: !!o.analyze, dialect: o.dialect || 'postgres' }),
      });
      return await r.json();
    } catch (err) {
      return { success:false, error: err.message || String(err), plan:'' };
    }
  },
  async reset(dialect) {
    try {
      await fetch('/api/sandbox/reset', {
        method:'POST',
        headers:{ 'Content-Type':'application/json' },
        body: JSON.stringify({ dialect: dialect || 'postgres' }),
      });
    } catch (e) {}
  },
};

// ─── BOOTSTRAP: pull curriculum from API, hydrate globals ───
window.SQLAB_READY = (async () => {
  let bundle;
  try {
    const res = await fetch('/api/curriculum');
    bundle = await res.json();
  } catch (err) {
    console.error('[SQLab] failed to load curriculum from API', err);
    bundle = { exercises:{}, challenges:[], injectionLabs:{}, theoryContent:{}, curriculum:{tracks:[]}, dbSchema:{} };
  }

  // Reconstitute EXERCISES with executable validate() functions
  const EXERCISES = {};
  for (const [id, ex] of Object.entries(bundle.exercises || {})) {
    EXERCISES[id] = {
      ...ex,
      starterCode: ex.starterCode || '',
      validateSpec: ex.validate || null,
      validate: makeValidator(ex.validate),
    };
  }
  window.EXERCISES = EXERCISES;

  // CHALLENGES — same shape as exercises plus a few display fields
  window.CHALLENGES = (bundle.challenges || []).map(c => ({
    ...c,
    validateSpec: c.validate || null,
    validate: makeValidator(c.validate),
  }));

  // INJECTION_LABS — convert detectExpr into a detect() function
  const labs = {};
  for (const [id, lab] of Object.entries(bundle.injectionLabs || {})) {
    labs[id] = { ...lab, detect: makeDetector(lab.detectExpr) };
  }
  window.INJECTION_LABS = labs;

  window.THEORY_CONTENT = bundle.theoryContent || {};
  window.CURRICULUM     = bundle.curriculum || { tracks:[] };
  window.DB_SCHEMA      = bundle.dbSchema || {};

  console.log('[SQLab] curriculum loaded',
    Object.keys(EXERCISES).length, 'exercises ·',
    window.CHALLENGES.length, 'challenges ·',
    Object.keys(labs).length, 'CTF labs ·',
    Object.keys(window.THEORY_CONTENT).length, 'lessons ·',
    window.CURRICULUM.tracks?.length || 0, 'tracks');
})();
