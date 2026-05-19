// screens/Sandbox.jsx — Free SQL playground

const { useState, useRef, useCallback } = React;

function Sandbox() {
  const { SQLEditor, DataTable, Icon } = window;
  const { DB_SCHEMA } = window;

  const STARTER = `-- SQL Sandbox — write any query against the available tables
-- Tables: employees, departments, users, products, orders

SELECT e.name, d.name AS department, e.salary
FROM employees e
JOIN departments d ON e.dept_id = d.id
ORDER BY e.salary DESC;`;

  const [code, setCode]           = useState(STARTER);
  const [result, setResult]       = useState(null);
  const [status, setStatus]       = useState('idle');
  const [activeTable, setActiveTable] = useState('employees');
  const [schemaTab, setSchemaTab] = useState('schema');
  const [history, setHistory]     = useState([]);
  const [histOpen, setHistOpen]   = useState(false);
  const [plan, setPlan]           = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [dialect, setDialect]     = useState(() => localStorage.getItem('sqlab_dialect') || 'postgres');
  const [refOpen, setRefOpen]     = useState(false);
  React.useEffect(() => { localStorage.setItem('sqlab_dialect', dialect); }, [dialect]);

  const tables = Object.keys(DB_SCHEMA);

  const runQuery = useCallback(async () => {
    if (!window.sqlEngine) return;
    setStatus('running');
    setPlan(null);
    const res = await window.sqlEngine.execute(code, dialect);
    setResult(res);
    setStatus(res.success ? 'done' : 'error');
    if (res.success && code.trim()) {
      const full = code.trim();
      const display = full.length > 80 ? full.slice(0, 80) + '…' : full;
      setHistory(h => [{ code: full, display, rows: res.rowCount, ts: new Date().toLocaleTimeString() }, ...h.slice(0, 9)]);
    }
  }, [code, dialect]);

  const explainQuery = useCallback(async (analyze) => {
    if (!window.sqlEngine || !window.sqlEngine.explain) return;
    setPlanLoading(true);
    setPlan(null);
    try {
      const data = await window.sqlEngine.explain(code, { analyze: !!analyze, dialect });
      setPlan(data);
    } finally { setPlanLoading(false); }
  }, [code, dialect]);

  const fmtErr = (e) => (window.friendlySqlError ? window.friendlySqlError(e) : e);

  const schema = DB_SCHEMA[activeTable];

  const sideW = 200;

  return (
    <div className="sqlab-screen" style={{ height:'100vh', display:'flex', flexDirection:'column', overflow:'hidden', fontFamily:"'DM Sans',sans-serif" }}>

      {/* ── Header ── */}
      <div style={{ height:48, background:'#0d1117', borderBottom:'1px solid #21262d',
                    display:'flex', alignItems:'center', padding:'0 18px', gap:12, flexShrink:0 }}>
        <div style={{ display:'flex', alignItems:'center', gap:8 }}>
          <Icon.Grid s={16} />
          <span style={{ color:'#e6edf3', fontWeight:700, fontSize:14 }}>SQL Sandbox</span>
        </div>
        <div style={{ color:'#7d8590', fontSize:12.5 }}>— Free-form query playground</div>
        <div style={{ flex:1 }} />
        <div style={{ display:'flex', gap:0, background:'#0d1117', border:'1px solid #30363d', borderRadius:6, overflow:'hidden' }}>
          {[['postgres','PostgreSQL'], ['mysql','MySQL']].map(([k,label]) => (
            <button key={k} onClick={() => setDialect(k)} style={{
              padding:'6px 12px', background: dialect===k ? '#388bfd' : 'transparent',
              color: dialect===k ? '#fff' : '#8b949e', border:'none', cursor:'pointer',
              fontSize:11.5, fontFamily:"'DM Sans',sans-serif", fontWeight:600,
            }}>{label}</button>
          ))}
        </div>
        <button onClick={() => { setCode(''); setResult(null); setStatus('idle'); }} aria-label="Clear the editor" style={{
          display:'flex', alignItems:'center', gap:5, padding:'6px 12px', background:'transparent',
          border:'1px solid #30363d', borderRadius:6, color:'#8b949e', fontSize:12, cursor:'pointer',
          fontFamily:"'DM Sans',sans-serif",
        }}>
          <Icon.RefreshCw s={12} /> Clear
        </button>
        <button onClick={() => window.sqlEngine?.reset(dialect)} aria-label="Reset the sandbox database to seed data" style={{
          padding:'6px 12px', background:'transparent', border:'1px solid #30363d',
          borderRadius:6, color:'#8b949e', fontSize:12, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
        }}>Reset DB</button>
        <button onClick={() => setRefOpen(r => !r)} aria-label="Toggle SQL Quick Reference panel" style={{
          padding:'6px 12px', background: refOpen ? '#388bfd18' : 'transparent',
          border:`1px solid ${refOpen ? '#388bfd50' : '#30363d'}`, borderRadius:6,
          color: refOpen ? '#388bfd' : '#8b949e', fontSize:12, cursor:'pointer',
          fontFamily:"'DM Sans',sans-serif", fontWeight:600,
        }}>📖 Reference</button>
      </div>

      <div className="sqlab-split" style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* ── Left: schema explorer ── */}
        <div style={{ width:sideW, minWidth:sideW, background:'#0d1117', borderRight:'1px solid #21262d',
                      display:'flex', flexDirection:'column', overflow:'hidden', flexShrink:0 }}>
          <div style={{ padding:'10px 10px 6px', color:'#7d8590', fontSize:10, fontWeight:700,
                         textTransform:'uppercase', letterSpacing:.6 }}>Tables</div>
          <div style={{ display:'flex', flexDirection:'column', gap:1, padding:'0 6px' }}>
            {tables.map(t => (
              <button key={t} onClick={() => setActiveTable(t)} style={{
                display:'flex', alignItems:'center', justifyContent:'space-between',
                padding:'7px 10px', borderRadius:6, border:'none', cursor:'pointer',
                fontFamily:"'JetBrains Mono',monospace", fontSize:12.5,
                background: activeTable === t ? '#388bfd18' : 'transparent',
                color: activeTable === t ? '#58a6ff' : '#8b949e',
                textAlign:'left', width:'100%',
              }}>
                <span>{t}</span>
                <span style={{ color:'#7d8590', fontSize:10.5 }}>{DB_SCHEMA[t].cols.length}</span>
              </button>
            ))}
          </div>

          <div style={{ borderTop:'1px solid #21262d', margin:'8px 0' }} />

          {/* Schema / Preview tabs */}
          <div style={{ display:'flex', padding:'0 6px', gap:2 }}>
            {['schema','preview'].map(tab => (
              <button key={tab} onClick={() => setSchemaTab(tab)} style={{
                flex:1, padding:'5px 0', borderRadius:5, border:'none', cursor:'pointer',
                background: schemaTab === tab ? '#21262d' : 'transparent',
                color: schemaTab === tab ? '#e6edf3' : '#7d8590',
                fontSize:10.5, fontWeight:600, textTransform:'uppercase', letterSpacing:.4,
                fontFamily:"'DM Sans',sans-serif",
              }}>{tab}</button>
            ))}
          </div>

          <div style={{ flex:1, overflow:'auto', padding:'8px 6px' }}>
            {schemaTab === 'schema' && schema && schema.cols.map(col => (
              <div key={col.name} style={{ display:'flex', flexDirection:'column', padding:'5px 8px',
                                           borderRadius:4, marginBottom:1,
                                           fontFamily:"'JetBrains Mono',monospace" }}>
                <div style={{ display:'flex', alignItems:'center', gap:5 }}>
                  {col.pk && <span style={{ color:'#d29922', fontSize:9, fontWeight:700 }}>PK</span>}
                  {col.fk && <span style={{ color:'#388bfd', fontSize:9, fontWeight:700 }}>FK</span>}
                  {!col.pk && !col.fk && <span style={{ width:17 }} />}
                  <span style={{ color:'#c9d1d9', fontSize:12 }}>{col.name}</span>
                </div>
                <span style={{ color:'#7d8590', fontSize:10.5, paddingLeft:22 }}>{col.type}</span>
              </div>
            ))}
            {schemaTab === 'preview' && schema && (
              <div style={{ overflowX:'auto' }}>
                <table style={{ borderCollapse:'collapse', fontSize:10.5, fontFamily:"'JetBrains Mono',monospace", width:'100%' }}>
                  <thead>
                    <tr>
                      {schema.cols.slice(0,3).map(c => (
                        <th key={c.name} style={{ padding:'4px 6px', color:'#7d8590', textAlign:'left',
                                                    borderBottom:'1px solid #21262d', whiteSpace:'nowrap', fontSize:10 }}>{c.name}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {schema.preview.slice(0,4).map((row, i) => (
                      <tr key={i}>
                        {schema.cols.slice(0,3).map(c => (
                          <td key={c.name} style={{ padding:'4px 6px', color:'#8b949e',
                                                     borderBottom:'1px solid #21262d18', whiteSpace:'nowrap',
                                                     maxWidth:80, overflow:'hidden', textOverflow:'ellipsis' }}>
                            {row[c.name] === null ? <em style={{color:'#7d8590'}}>NULL</em> : String(row[c.name]).slice(0,12)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>

        {/* ── Center + Right: editor + results ── */}
        <div style={{ flex:1, display:'flex', overflow:'hidden', minWidth:0 }}>
        <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minWidth:0 }}>

          {/* Editor */}
          <div style={{ flex:'0 0 55%', borderBottom:'1px solid #21262d', display:'flex', flexDirection:'column', minHeight:0 }}>
            <div style={{ flex:1, overflow:'hidden' }}>
              <SQLEditor value={code} onChange={setCode} height="100%" onRun={runQuery} />
            </div>

            {/* Editor toolbar */}
            <div style={{ padding:'8px 14px', background:'#080c12', borderTop:'1px solid #21262d',
                           display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
              <div style={{ display:'flex', align:'center', gap:14 }}>
                <span style={{ color:'#7d8590', fontSize:11.5, fontFamily:"'JetBrains Mono',monospace" }}>
                  Ctrl+Enter to run
                </span>
                {/* Query history */}
                <div style={{ position:'relative' }}>
                  <button onClick={() => setHistOpen(h => !h)} style={{
                    background:'none', border:'none', color:'#7d8590', fontSize:12, cursor:'pointer',
                    fontFamily:"'DM Sans',sans-serif", display:'flex', alignItems:'center', gap:4,
                  }}>
                    History ({history.length})
                    <Icon.ChevronDown s={12} />
                  </button>
                  {histOpen && history.length > 0 && (
                    <div style={{ position:'absolute', bottom:'100%', left:0, width:340, background:'#161b22',
                                   border:'1px solid #30363d', borderRadius:8, overflow:'hidden', zIndex:20,
                                   boxShadow:'0 8px 24px #00000060', marginBottom:4 }}>
                      {history.map((h, i) => (
                        <button key={i} onClick={() => { setCode(h.code); setHistOpen(false); }} style={{
                          display:'flex', justifyContent:'space-between', alignItems:'center',
                          width:'100%', padding:'9px 12px', background:'none', border:'none',
                          borderBottom: i < history.length-1 ? '1px solid #21262d' : 'none',
                          cursor:'pointer', textAlign:'left', fontFamily:"'JetBrains Mono',monospace", fontSize:11.5,
                          color:'#8b949e',
                        }}
                        onMouseEnter={e => e.currentTarget.style.background='#1c2431'}
                        onMouseLeave={e => e.currentTarget.style.background='none'}
                        >
                          <span style={{ overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap', flex:1 }}>{h.display}</span>
                          <span style={{ color:'#7d8590', fontSize:10.5, marginLeft:8, flexShrink:0 }}>{h.ts}</span>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
              <button onClick={() => explainQuery(false)} disabled={planLoading || status === 'running'} style={{
                display:'flex', alignItems:'center', gap:5, padding:'7px 12px',
                background:'transparent', border:'1px solid #30363d', borderRadius:6,
                color: (planLoading || status === 'running') ? '#7d8590' : '#8b949e',
                fontSize:12, cursor: (planLoading || status === 'running') ? 'default' : 'pointer',
                fontFamily:"'DM Sans',sans-serif",
              }} aria-label="Show the query plan (EXPLAIN)" title="Show query plan (EXPLAIN)">
                {planLoading ? '…' : 'Explain'}
              </button>
              <button onClick={() => explainQuery(true)} disabled={planLoading || status === 'running'} style={{
                display:'flex', alignItems:'center', gap:5, padding:'7px 12px',
                background:'transparent', border:'1px solid #30363d', borderRadius:6,
                color: (planLoading || status === 'running') ? '#7d8590' : '#8b949e',
                fontSize:12, cursor: (planLoading || status === 'running') ? 'default' : 'pointer',
                fontFamily:"'DM Sans',sans-serif",
              }} aria-label="Run EXPLAIN ANALYZE — actually executes the query" title="EXPLAIN ANALYZE — actually executes the query">
                Analyze
              </button>
              <button onClick={runQuery} aria-label="Run query (Ctrl+Enter)" style={{
                display:'flex', alignItems:'center', gap:6, padding:'7px 18px',
                background: status === 'running' ? '#21262d' : '#388bfd',
                border:'none', borderRadius:6, color:'#fff', fontSize:13, fontWeight:600,
                cursor: status === 'running' ? 'default' : 'pointer', fontFamily:"'DM Sans',sans-serif",
              }}>
                <Icon.Play s={12} /> {status === 'running' ? 'Running…' : 'Run Query'}
              </button>
            </div>
          </div>

          {/* Results */}
          <div style={{ flex:1, display:'flex', flexDirection:'column', overflow:'hidden', minHeight:0 }}>
            <div role="status" aria-live="polite" style={{ height:36, background:'#0d1117', borderBottom:'1px solid #21262d',
                           display:'flex', alignItems:'center', padding:'0 14px', gap:8, flexShrink:0 }}>
              <span style={{ color:'#7d8590', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5, fontFamily:"'DM Sans',sans-serif" }}>
                Results
              </span>
              {result && result.success && (
                <span style={{ color:'#3fb950', fontSize:12, fontFamily:"'DM Sans',sans-serif" }}>
                  {result.rowCount} row{result.rowCount!==1?'s':''} · {result.ms}ms
                </span>
              )}
              {result && !result.success && (
                <span style={{ color:'#f85149', fontSize:12, fontFamily:"'DM Sans',sans-serif" }}>
                  Error
                </span>
              )}
            </div>
            <div style={{ flex:1, overflow:'auto', background:'#080c12' }}>
              {!result && !plan && (
                <div style={{ padding:'32px 20px', color:'#7d8590', fontSize:13, fontFamily:"'DM Sans',sans-serif", lineHeight:1.8 }}>
                  Run a query to see results here.<br/>
                  <span style={{fontSize:12}}>Available: <span style={{fontFamily:"'JetBrains Mono',monospace",color:'#8b949e'}}>employees, departments, users, products, orders</span></span>
                </div>
              )}
              {plan && (
                <div style={{ margin:16 }}>
                  <div style={{ color:'#58a6ff', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5, marginBottom:6, fontFamily:"'DM Sans',sans-serif" }}>
                    Query Plan {plan.runtimeMs != null && <span style={{ color:'#8b949e', marginLeft:6 }}>· {plan.runtimeMs}ms</span>}
                  </div>
                  {plan.success ? (
                    <pre style={{ margin:0, padding:'12px 14px', background:'#0d1117', border:'1px solid #21262d', borderRadius:8,
                                  color:'#c9d1d9', fontFamily:"'JetBrains Mono',monospace", fontSize:12, lineHeight:1.6, whiteSpace:'pre', overflowX:'auto' }}>
                      {plan.plan}
                    </pre>
                  ) : (
                    <div role="alert" style={{ padding:'12px 14px', background:'#f8514910', border:'1px solid #f8514930',
                                  borderRadius:8, color:'#f85149', fontFamily:"'JetBrains Mono',monospace", fontSize:12.5 }}>
                      {fmtErr(plan.error)}
                    </div>
                  )}
                </div>
              )}
              {result && !result.success && (
                <div role="alert" style={{ margin:16, padding:'14px 16px', background:'#f8514910', border:'1px solid #f8514930',
                               borderRadius:8, color:'#f85149', fontFamily:"'DM Sans',sans-serif", fontSize:13, lineHeight:1.7 }}>
                  {fmtErr(result.error)}
                </div>
              )}
              {result && result.success && result.rows.length > 0 && (
                <DataTable columns={result.columns} rows={result.rows} />
              )}
              {result && result.success && result.rows.length === 0 && (
                <div style={{ padding:'24px 16px', color:'#8b949e', fontSize:13, fontFamily:"'DM Sans',sans-serif" }}>
                  Query executed successfully · 0 rows returned.
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── SQL Quick Reference ── */}
        {refOpen && (
          <div style={{ width:264, minWidth:264, background:'#0d1117', borderLeft:'1px solid #21262d',
                         overflow:'auto', fontFamily:"'DM Sans',sans-serif", flexShrink:0 }}>
            <div style={{ padding:'10px 14px 8px', color:'#8b949e', fontSize:10, fontWeight:700,
                           textTransform:'uppercase', letterSpacing:.6, borderBottom:'1px solid #21262d',
                           display:'flex', justifyContent:'space-between', alignItems:'center' }}>
              <span>SQL Quick Reference</span>
              <button onClick={() => setRefOpen(false)} style={{ background:'none', border:'none',
                color:'#7d8590', cursor:'pointer', fontSize:14, padding:'0 2px', lineHeight:1 }}>✕</button>
            </div>
            {[
              { label: 'SELECT', items: [
                'SELECT col1, col2 FROM tbl',
                'SELECT DISTINCT col FROM tbl',
                'SELECT * FROM tbl WHERE cond',
                'SELECT col AS alias FROM tbl',
              ]},
              { label: 'JOINS', items: [
                'INNER JOIN t2 ON t1.id = t2.fk',
                'LEFT JOIN t2 ON t1.id = t2.fk',
                'SELF: FROM t a JOIN t b ON a.mgr=b.id',
              ]},
              { label: 'AGGREGATE', items: [
                'COUNT(*), COUNT(DISTINCT col)',
                'SUM(col), AVG(col), MAX, MIN',
                'GROUP BY col HAVING cond',
                'FILTER (WHERE cond) after agg',
              ]},
              { label: 'WINDOW', items: [
                'RANK() OVER (PARTITION BY c ORDER BY s DESC)',
                'ROW_NUMBER() OVER (PARTITION BY c ORDER BY d)',
                'LAG(col) OVER (ORDER BY col)',
                'SUM(col) OVER (ORDER BY col)',
                'SUM(col) OVER ()  -- grand total',
                'AVG(sal) OVER (ORDER BY sal ROWS BETWEEN 2 PRECEDING AND CURRENT ROW)',
                'NTILE(4) OVER (ORDER BY col)',
                'PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY col)',
              ]},
              { label: 'CTE', items: [
                'WITH cte AS (SELECT ...) SELECT * FROM cte',
                'WITH RECURSIVE r AS (anchor UNION ALL step)',
                'WITH a AS (...), b AS (...) SELECT ...',
              ]},
              { label: 'SUBQUERY', items: [
                'WHERE col > (SELECT AVG(col) FROM t)',
                'WHERE EXISTS (SELECT 1 FROM t WHERE cond)',
                'WHERE col IN (SELECT col FROM t)',
              ]},
              { label: 'DATE', items: [
                "DATE_TRUNC('month', created_at)",
                "EXTRACT(YEAR FROM date_col)",
                "date_col + INTERVAL '30 days'",
                "AGE(now(), hire_date)",
              ]},
              { label: 'STRING', items: [
                'UPPER(col), LOWER(col)',
                "col LIKE '%pattern%'",
                'LENGTH(col), TRIM(col)',
                "a || ' ' || b  -- concat",
              ]},
              { label: 'CONDITIONAL', items: [
                'CASE WHEN c THEN v ELSE d END',
                'COALESCE(col, default_val)',
                'NULLIF(col, 0)',
              ]},
            ].map(section => (
              <div key={section.label} style={{ borderBottom:'1px solid #21262d20', padding:'8px 14px' }}>
                <div style={{ color:'#8b949e', fontSize:10, fontWeight:700, letterSpacing:.5,
                               textTransform:'uppercase', marginBottom:5 }}>{section.label}</div>
                {section.items.map((item, i) => (
                  <div key={i} style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:10.5,
                                         color:'#7d8590', lineHeight:1.7 }}>
                    {item}
                  </div>
                ))}
              </div>
            ))}
          </div>
        )}
        </div>
      </div>

      <style>{`
        button:focus-visible, [tabindex]:focus-visible, a:focus-visible {
          outline:2px solid #58a6ff; outline-offset:2px; border-radius:4px;
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration:0.001ms !important; transition-duration:0.001ms !important; }
        }
        .hl-k { color:#ff7b72; font-weight:600; }
        .hl-s { color:#a5d6ff; }
        .hl-c { color:#8b949e; font-style:italic; }
        .hl-n { color:#79c0ff; }
        .hl-o { color:#e6edf3; }
        .hl-i { color:#cae8ff; }
      `}</style>
    </div>
  );
}

Object.assign(window, { Sandbox });
