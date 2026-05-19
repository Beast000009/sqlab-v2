// screens/ExerciseLab.jsx — with confetti, solution reveal, friendly errors, keyboard shortcuts

const { useState, useRef, useEffect, useCallback } = React;

// ─── Confetti ───────────────────────────────────────────────
function prefersReducedMotion() {
  return typeof window !== 'undefined' && window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function Confetti({ active }) {
  const [particles] = useState(() =>
    Array.from({ length: 55 }, (_, i) => ({
      id: i,
      x: Math.random() * 100,
      delay: Math.random() * 0.7,
      dur: 1.2 + Math.random() * 0.9,
      color: ['#388bfd','#3fb950','#d29922','#f97316','#a5d6ff','#ff7b72','#79c0ff'][i % 7],
      size: 5 + Math.random() * 7,
      round: Math.random() > 0.5,
    }))
  );
  // a11y: respect prefers-reduced-motion — skip the animation entirely
  if (!active || prefersReducedMotion()) return null;
  return (
    <div style={{ position:'fixed', inset:0, pointerEvents:'none', zIndex:9999, overflow:'hidden' }}>
      {particles.map(p => (
        <div key={p.id} style={{
          position:'absolute', left:`${p.x}%`, top:'-20px',
          width:p.size, height:p.size, background:p.color,
          borderRadius: p.round ? '50%' : '2px',
          animation:`sqlab-drop ${p.dur}s ${p.delay}s ease-in forwards`,
        }} />
      ))}
      <style>{`
        @keyframes sqlab-drop {
          0%   { transform:translateY(0) rotate(0deg) scale(1); opacity:1; }
          70%  { opacity:0.9; }
          100% { transform:translateY(105vh) rotate(800deg) scale(0.5); opacity:0; }
        }
      `}</style>
    </div>
  );
}

// ─── Friendly SQL error messages ────────────────────────────
// Delegates to the shared window.friendlySqlError (app-data.js)
// so the mapping lives in exactly one place.
function friendlyError(err) {
  if (window.friendlySqlError) return window.friendlySqlError(err);
  return err || 'Unknown error';
}

// ─── Main ExerciseLab component ─────────────────────────────
function ExerciseLab({ exerciseId, isChallenge, onBack, onComplete, completed }) {
  const { SQLEditor, DataTable, DiffBadge, TopicTag, Icon } = window;
  const { EXERCISES, CHALLENGES, DB_SCHEMA } = window;

  const item = EXERCISES[exerciseId] || CHALLENGES.find(c => c.id === exerciseId);

  const [code, setCode]               = useState(item?.starterCode || 'SELECT ');
  const [result, setResult]           = useState(null);
  const [status, setStatus]           = useState('idle');
  const [rightTab, setRightTab]       = useState('schema');
  const [leftTab, setLeftTab]         = useState('problem');
  const [activeTable, setActiveTable] = useState(item?.tables?.[0] || 'employees');
  const [hintLevel, setHintLevel]     = useState(0);
  const [showSuccess, setShowSuccess] = useState(false);
  const [attempts, setAttempts]       = useState(0);
  const [confetti, setConfetti]       = useState(false);
  const [solutionShown, setSolutionShown] = useState(false);
  const [plan, setPlan]               = useState(null);
  const [planLoading, setPlanLoading] = useState(false);
  const [askReveal, setAskReveal]     = useState(false);
  const [slowHint, setSlowHint]       = useState(false);
  const slowTimer = useRef(null);

  const alreadyDone = completed.exercises.has(exerciseId) || completed.challenges.has(exerciseId);

  useEffect(() => {
    if (item) {
      setCode(item.starterCode || 'SELECT ');
      setResult(null); setStatus('idle'); setRightTab('schema');
      setActiveTable(item.tables?.[0] || 'employees');
      setHintLevel(0); setAttempts(0); setSolutionShown(false); setPlan(null);
      setShowSuccess(alreadyDone);
      setConfetti(false);
    }
  }, [exerciseId]);

  const triggerConfetti = () => {
    setConfetti(true);
    setTimeout(() => setConfetti(false), 3200);
  };

  const runQuery = useCallback(async () => {
    if (!window.sqlEngine) return;
    setStatus('running');
    setPlan(null);
    setSlowHint(false);
    clearTimeout(slowTimer.current);
    slowTimer.current = setTimeout(() => setSlowHint(true), 2000);
    const res = await window.sqlEngine.execute(code, item?.dialect || 'postgres');
    clearTimeout(slowTimer.current);
    setSlowHint(false);
    setResult(res);
    setRightTab('results');

    if (!res.success) {
      setStatus('error');
      setAttempts(a => a + 1);
    } else if (item?.validate) {
      const valid = item.validate(res);
      if (valid) {
        setStatus('success');
        setShowSuccess(true);
        if (!alreadyDone) triggerConfetti();
        onComplete && onComplete(exerciseId);
      } else {
        setStatus('wrong');
        setAttempts(a => a + 1);
      }
    } else {
      setStatus('ran');
      if (res.rows.length > 0) onComplete && onComplete(exerciseId);
    }
  }, [code, exerciseId]);

  const explainQuery = useCallback(async () => {
    if (!window.sqlEngine || !window.sqlEngine.explain) return;
    setPlanLoading(true);
    setPlan(null);
    const p = await window.sqlEngine.explain(code, { analyze: true, dialect: item?.dialect || 'postgres' });
    setPlan(p);
    setPlanLoading(false);
    setRightTab('results');
  }, [code, exerciseId]);

  const SOLUTION_FALLBACK = '-- No solution available';
  const revealSolution = () => {
    if (solutionShown) { setCode(item.solution || SOLUTION_FALLBACK); return; }
    setAskReveal(true);
  };
  const confirmReveal = () => {
    setSolutionShown(true);
    setCode(item.solution || SOLUTION_FALLBACK);
    setAskReveal(false);
  };

  if (!item) return <div style={{ padding:40, color:'#8b949e', fontFamily:"'DM Sans',sans-serif" }}>Exercise not found.</div>;

  const schema = DB_SCHEMA[activeTable];

  // ── Progressive hint ladder (PLAN §7.7) ──────────────────
  // Prefer a tiered item.hints array; gracefully fall back to
  // the single legacy item.hint so existing content still works.
  const HINT_LABELS = ['Conceptual', 'Structural', 'Spoiler'];
  const hintList = (Array.isArray(item.hints) && item.hints.length
    ? item.hints
    : (item.hint ? [item.hint] : [])
  ).map((h, i) => {
    const o = typeof h === 'string' ? { html: h } : (h || {});
    return { label: o.label || HINT_LABELS[i] || `Hint ${i + 1}`, html: o.html || o.text || '' };
  });
  const moreHints = hintLevel < hintList.length;

  // ── Specific, teachable wrong-answer feedback ────────────
  const failReasons = (status === 'wrong' && result?.success && window.explainValidation)
    ? window.explainValidation(item.validateSpec, result)
    : [];

  return (
    <div className="sqlab-screen" style={{ height:'100vh', display:'flex', flexDirection:'column', overflow:'hidden', fontFamily:"'DM Sans',sans-serif" }}>
      <Confetti active={confetti} />

      {/* ── In-app confirm modal (replaces window.confirm) ─── */}
      {askReveal && (
        <div role="dialog" aria-modal="true" aria-labelledby="reveal-title"
             onKeyDown={e => { if (e.key === 'Escape') setAskReveal(false); }}
             style={{ position:'fixed', inset:0, zIndex:10000, display:'grid', placeItems:'center',
                      background:'rgba(1,4,9,.7)', padding:24 }}>
          <div style={{ maxWidth:420, width:'100%', background:'#0d1117', border:'1px solid #30363d',
                        borderRadius:12, padding:'22px 24px' }}>
            <h2 id="reveal-title" style={{ margin:'0 0 8px', fontSize:16, color:'#e6edf3', fontWeight:700 }}>
              Show the solution?
            </h2>
            <p style={{ margin:'0 0 18px', fontSize:13.5, color:'#a3acb8', lineHeight:1.6 }}>
              This exercise won’t be marked as completed if you reveal the answer.
            </p>
            <div style={{ display:'flex', gap:10, justifyContent:'flex-end' }}>
              <button onClick={() => setAskReveal(false)} autoFocus style={{
                padding:'8px 16px', background:'#21262d', border:'1px solid #30363d',
                borderRadius:7, color:'#e6edf3', fontSize:13, cursor:'pointer',
                fontFamily:"'DM Sans',sans-serif" }}>Cancel</button>
              <button onClick={confirmReveal} style={{
                padding:'8px 16px', background:'#f85149', border:'none', borderRadius:7,
                color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer',
                fontFamily:"'DM Sans',sans-serif" }}>Show solution</button>
            </div>
          </div>
        </div>
      )}

      {/* ── Header ─────────────────────────────────────────── */}
      <div style={{ height:52, background:'#0d1117', borderBottom:'1px solid #21262d',
                    display:'flex', alignItems:'center', padding:'0 18px', gap:12, flexShrink:0 }}>
        <button onClick={onBack} title="Back (Esc)" aria-label="Go back to the list" style={{
          background:'none', border:'none', color:'#8b949e', cursor:'pointer',
          display:'flex', alignItems:'center', gap:5, fontSize:13,
          fontFamily:"'DM Sans',sans-serif", padding:0,
        }}>← Back</button>
        <div style={{ width:1, height:20, background:'#21262d' }} />
        <span style={{ color:'#e6edf3', fontWeight:600, fontSize:14, flex:1 }}>{item.title}</span>
        <DiffBadge level={item.difficulty} />
        <TopicTag>{item.topic}</TopicTag>
        {item.dialect === 'mysql' && (
          <span style={{ fontSize:11, color:'#fbbf24', background:'#fbbf2418', padding:'2px 8px', borderRadius:4, fontWeight:700, letterSpacing:.4 }}>MYSQL</span>
        )}
        {item.dialect !== 'mysql' && (
          <span style={{ fontSize:11, color:'#79c0ff', background:'#388bfd18', padding:'2px 8px', borderRadius:4, fontWeight:700, letterSpacing:.4 }}>POSTGRES</span>
        )}
        {isChallenge && <span style={{ fontSize:11, color:'#d29922', background:'#d2992218', padding:'2px 8px', borderRadius:4, fontWeight:700 }}>CHALLENGE</span>}
        {(alreadyDone || showSuccess) && (
          <span style={{ color:'#3fb950', fontSize:13, fontWeight:600, display:'flex', alignItems:'center', gap:4 }}>
            <Icon.Check s={13} /> Solved
          </span>
        )}
      </div>

      {/* ── Top panel: description + schema ────────────────── */}
      <div className="sqlab-split sqlab-toppane" style={{ display:'flex', height:'38%', minHeight:160, borderBottom:'1px solid #21262d', flexShrink:0 }}>

        {/* Problem */}
        <div style={{ flex:'0 0 52%', borderRight:'1px solid #21262d', overflow:'auto', display:'flex', flexDirection:'column' }}>
          {item.editorial && (
            <div role="tablist" aria-label="Problem views" style={{ display:'flex', borderBottom:'1px solid #21262d', padding:'0 18px', gap:14, flexShrink:0 }}>
              {[['problem','Problem'], ['editorial','Editorial']].map(([k,label]) => (
                <button key={k} role="tab" aria-selected={leftTab===k} onClick={() => setLeftTab(k)} style={{
                  background:'none', border:'none', padding:'10px 4px', cursor:'pointer',
                  fontSize:12, fontFamily:"'DM Sans',sans-serif",
                  color: leftTab===k ? '#e6edf3' : '#8b949e',
                  borderBottom: leftTab===k ? '2px solid #388bfd' : '2px solid transparent',
                  fontWeight: leftTab===k ? 600 : 500,
                }}>{label}</button>
              ))}
            </div>
          )}
          {leftTab === 'editorial' && item.editorial ? (
            <div style={{ padding:'18px 22px', color:'#c9d1d9', fontSize:13.5, lineHeight:1.75, flex:1 }}
                 dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(item.editorial) }} />
          ) : (
            <div style={{ padding:'18px 22px', color:'#c9d1d9', fontSize:13.5, lineHeight:1.8, flex:1 }}
                 dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(item.description) }} />
          )}

          {/* Concept + table quick-reference chips */}
          <div style={{ padding:'4px 22px 6px', display:'flex', gap:5, flexWrap:'wrap' }}>
            {item.topic && (
              <span style={{ padding:'2px 8px', background:'#388bfd12', border:'1px solid #388bfd25',
                              borderRadius:4, fontSize:11, color:'#58a6ff', fontFamily:"'DM Sans',sans-serif",
                              fontWeight:600 }}>
                {item.topic}
              </span>
            )}
            {(item.tables || []).map(t => (
              <span key={t} style={{ padding:'2px 8px', background:'#21262d', border:'1px solid #30363d',
                                      borderRadius:4, fontSize:11, color:'#7d8590',
                                      fontFamily:"'JetBrains Mono',monospace" }}>
                {t}
              </span>
            ))}
          </div>

          {!isChallenge && (
            <div style={{ padding:'0 22px 16px', display:'flex', gap:10, flexWrap:'wrap', alignItems:'center' }}>
              {hintList.length > 0 && moreHints && (
                <button
                  onClick={() => setHintLevel(l => Math.min(l + 1, hintList.length))}
                  aria-label={hintLevel === 0 ? 'Reveal first hint' : `Reveal next hint, ${hintLevel + 1} of ${hintList.length}`}
                  style={{
                    display:'flex', alignItems:'center', gap:6, background:'none', border:'none',
                    color: hintLevel > 0 ? '#d29922' : '#7d8590', cursor:'pointer', fontSize:13,
                    fontFamily:"'DM Sans',sans-serif", padding:0, fontWeight:500,
                  }}>
                  <Icon.Lightbulb s={14} />
                  {hintLevel === 0
                    ? (hintList.length > 1 ? `Show hint (1 of ${hintList.length})` : 'Show hint')
                    : `Next hint (${hintLevel + 1} of ${hintList.length})`}
                </button>
              )}
              {hintLevel > 0 && (
                <button onClick={() => setHintLevel(0)} aria-label="Hide all hints" style={{
                  background:'none', border:'none', color:'#7d8590', cursor:'pointer',
                  fontSize:12, fontFamily:"'DM Sans',sans-serif", padding:0,
                }}>Hide hints</button>
              )}
              {attempts >= 2 && !showSuccess && item.solution && (
                <button onClick={revealSolution} aria-label={solutionShown ? 'Load the full solution into the editor' : 'Show the full solution'} style={{
                  display:'flex', alignItems:'center', gap:5, background:'none',
                  border:'1px solid #f8514930', borderRadius:6, padding:'3px 10px',
                  color: solutionShown ? '#f85149' : '#8b949e', cursor:'pointer',
                  fontSize:12, fontFamily:"'DM Sans',sans-serif",
                }}>
                  {solutionShown ? '📋 Load solution' : '💡 Show solution'}
                </button>
              )}
            </div>
          )}
          {!isChallenge && hintLevel > 0 && hintList.slice(0, hintLevel).map((h, i) => (
            <div key={i} role="note" style={{ margin:'0 22px 12px', padding:'12px 14px', background:'#d2992210',
                           border:'1px solid #d2992230', borderRadius:8, color:'#c9a227',
                           fontSize:13, lineHeight:1.6 }}>
              {hintList.length > 1 && (
                <div style={{ fontSize:10.5, fontWeight:700, letterSpacing:.5, textTransform:'uppercase',
                               color:'#d29922', opacity:.85, marginBottom:6 }}>
                  {h.label}
                </div>
              )}
              <div dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(h.html) }} />
            </div>
          ))}
        </div>

        {/* Schema panel */}
        <div style={{ flex:'0 0 48%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <div role="tablist" aria-label="Schema tables" style={{ display:'flex', borderBottom:'1px solid #21262d', background:'#0d1117', flexShrink:0 }}>
            {(item.tables || ['employees']).map(t => (
              <button key={t} role="tab" aria-selected={activeTable===t} onClick={() => setActiveTable(t)} style={{
                padding:'9px 14px', background:'none', border:'none',
                color: activeTable===t ? '#e6edf3' : '#7d8590',
                borderBottom: activeTable===t ? '2px solid #388bfd' : '2px solid transparent',
                cursor:'pointer', fontFamily:"'JetBrains Mono',monospace",
                fontSize:12, fontWeight:600, marginBottom:-1,
              }}>{t}</button>
            ))}
            <div style={{ flex:1 }} />
            {['schema','preview'].map(tab => (
              <button key={tab} onClick={() => setRightTab(tab)} style={{
                padding:'9px 14px', background:'none', border:'none',
                color: rightTab===tab ? '#8b949e' : '#7d8590',
                borderBottom: rightTab===tab ? '2px solid #30363d' : '2px solid transparent',
                cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
                fontSize:11, fontWeight:600, marginBottom:-1, textTransform:'uppercase', letterSpacing:.4,
              }}>{tab}</button>
            ))}
          </div>
          <div style={{ flex:1, overflow:'auto' }}>
            {(rightTab==='schema' || rightTab==='results') && schema && schema.cols.map(col => (
              <div key={col.name} style={{ display:'flex', alignItems:'center', gap:10,
                                           padding:'7px 16px', borderBottom:'1px solid #21262d18',
                                           fontFamily:"'JetBrains Mono',monospace", fontSize:12.5 }}>
                {col.pk && <span style={{ color:'#d29922', fontSize:10, fontWeight:700, width:18 }}>PK</span>}
                {col.fk && <span style={{ color:'#388bfd', fontSize:10, fontWeight:700, width:18 }}>FK</span>}
                {!col.pk && !col.fk && <span style={{ width:18 }} />}
                <span style={{ color:'#e6edf3', fontWeight:500, flex:1 }}>{col.name}</span>
                <span style={{ color:'#7d8590', fontSize:11 }}>{col.type}</span>
                {col.nullable && <span style={{ color:'#7d8590', fontSize:10 }}>NULL</span>}
                {col.fk && <span style={{ color:'#30363d', fontSize:10 }}>→ {col.fk}</span>}
              </div>
            ))}
            {rightTab==='preview' && schema && (
              <DataTable columns={schema.cols.map(c=>c.name)} rows={schema.preview} maxRows={5} />
            )}
          </div>
        </div>
      </div>

      {/* ── Bottom panel: editor + results ─────────────────── */}
      <div className="sqlab-split" style={{ display:'flex', flex:1, overflow:'hidden', minHeight:0 }}>

        {/* Editor */}
        <div style={{ flex:'0 0 55%', borderRight:'1px solid #21262d', display:'flex', flexDirection:'column' }}>
          <div style={{ flex:1, overflow:'hidden' }}>
            <SQLEditor value={code} onChange={setCode} height="100%" onRun={runQuery} />
          </div>

          {/* Status bar */}
          {status === 'error' && (
            <div role="status" aria-live="polite" style={{ padding:'7px 16px', background:'#f8514912', borderTop:'1px solid #f8514930',
                           color:'#f85149', fontSize:12.5, fontFamily:"'DM Sans',sans-serif",
                           display:'flex', alignItems:'center', gap:7 }}>
              <Icon.AlertCircle s={13} /> {friendlyError(result?.error)}
            </div>
          )}
          {status === 'wrong' && (
            <div role="status" aria-live="polite" style={{ padding:'8px 16px', background:'#d2992215', borderTop:'1px solid #d2992230',
                           color:'#d29922', fontSize:12.5, fontFamily:"'DM Sans',sans-serif" }}>
              <div style={{ display:'flex', alignItems:'center', gap:7, fontWeight:600 }}>
                <Icon.AlertCircle s={13} />
                Not quite — {result?.rowCount} row{result?.rowCount!==1?'s':''} returned.
              </div>
              {failReasons.length > 0 ? (
                <ul style={{ margin:'6px 0 0', paddingLeft:26, lineHeight:1.65 }}>
                  {failReasons.map((r, i) => <li key={i}>{r}</li>)}
                </ul>
              ) : (
                <div style={{ paddingLeft:20, marginTop:4, opacity:.85 }}>
                  The shape looks right but the values don't match the expected result. Re-check your filters and joins.
                </div>
              )}
              {attempts >= 2 && !isChallenge && hintList.length > 0 && (
                <div style={{ paddingLeft:20, marginTop:5, opacity:.85 }}>Reveal a hint above for guidance.</div>
              )}
            </div>
          )}

          {status === 'running' && slowHint && (
            <div role="status" aria-live="polite" style={{ padding:'7px 16px', background:'#388bfd12',
                           borderTop:'1px solid #388bfd30', color:'#79c0ff', fontSize:12.5,
                           fontFamily:"'DM Sans',sans-serif", display:'flex', alignItems:'center', gap:7 }}>
              <span style={{ width:11, height:11, border:'2px solid #21262d', borderTopColor:'#388bfd',
                             borderRadius:'50%', display:'inline-block', animation:'spin 0.8s linear infinite' }} />
              Still running… queries are capped at ~5s. Try narrowing your WHERE clause.
            </div>
          )}

          {/* Toolbar */}
          <div style={{ padding:'8px 14px', background:'#080c12', borderTop:'1px solid #21262d',
                         display:'flex', alignItems:'center', justifyContent:'space-between', flexShrink:0 }}>
            <span style={{ color:'#7d8590', fontSize:11.5, fontFamily:"'JetBrains Mono',monospace" }}>
              Ctrl+Enter to run · Esc to go back
            </span>
            <div style={{ display:'flex', gap:8 }}>
              <button onClick={() => { setCode(item.starterCode || 'SELECT '); setResult(null); setStatus('idle'); }} aria-label="Reset editor to starter code" style={{
                display:'flex', alignItems:'center', gap:5, padding:'6px 12px', background:'#21262d',
                border:'1px solid #30363d', borderRadius:6, color:'#8b949e', fontSize:12.5, cursor:'pointer',
              }}>
                <Icon.RefreshCw s={12} /> Reset
              </button>
              <button onClick={explainQuery} disabled={planLoading || status==='running'}
                aria-label="Explain the query plan with EXPLAIN ANALYZE"
                title="See how Postgres runs this query (EXPLAIN ANALYZE)"
                style={{
                  display:'flex', alignItems:'center', gap:5, padding:'6px 12px', background:'#21262d',
                  border:'1px solid #30363d', borderRadius:6, color:'#8b949e', fontSize:12.5,
                  cursor: planLoading ? 'default' : 'pointer',
                }}>
                <Icon.Zap s={12} /> {planLoading ? 'Explaining…' : 'Explain'}
              </button>
              <button onClick={runQuery} disabled={status==='running'} aria-label="Run query (Ctrl+Enter)" style={{
                display:'flex', alignItems:'center', gap:6, padding:'6px 16px',
                background: status==='running' ? '#21262d' : '#388bfd',
                border:'none', borderRadius:6, color:'#fff', fontSize:13, fontWeight:600,
                cursor: status==='running' ? 'default' : 'pointer',
              }}>
                <Icon.Play s={12} /> {status==='running' ? 'Running…' : 'Run Query'}
              </button>
            </div>
          </div>
        </div>

        {/* Results panel */}
        <div style={{ flex:'0 0 45%', display:'flex', flexDirection:'column', overflow:'hidden' }}>
          <div style={{ height:40, background:'#0d1117', borderBottom:'1px solid #21262d',
                         display:'flex', alignItems:'center', padding:'0 14px', gap:8, flexShrink:0 }}>
            <button onClick={() => setRightTab('results')} style={{
              padding:'0 12px', height:'100%', background:'none', border:'none',
              color: rightTab==='results' ? '#e6edf3' : '#7d8590',
              borderBottom: rightTab==='results' ? '2px solid #388bfd' : '2px solid transparent',
              fontFamily:"'DM Sans',sans-serif", fontSize:11.5, fontWeight:600, cursor:'pointer',
              textTransform:'uppercase', letterSpacing:.4,
            }}>Results</button>
            {result?.success && (
              <span style={{ color: status==='success'?'#3fb950' : '#7d8590', fontSize:11.5, fontFamily:"'DM Sans',sans-serif" }}>
                {result.rowCount} row{result.rowCount!==1?'s':''} · {result.ms}ms
              </span>
            )}
          </div>

          <div style={{ flex:1, overflow:'auto', background:'#080c12' }}>
            {/* Success banner */}
            {showSuccess && (
              <div role="status" aria-live="polite" style={{ margin:14, padding:'14px 16px', background:'#3fb95015',
                             border:'1px solid #3fb95030', borderRadius:10,
                             display:'flex', alignItems:'center', gap:12 }}>
                <div style={{ width:34, height:34, borderRadius:'50%', background:'#3fb95020',
                               border:'2px solid #3fb950', display:'flex', alignItems:'center',
                               justifyContent:'center', color:'#3fb950', flexShrink:0 }}>
                  <Icon.Check s={16} />
                </div>
                <div>
                  <div style={{ color:'#3fb950', fontWeight:700, fontSize:14, fontFamily:"'DM Sans',sans-serif" }}>
                    {item.successMsg || 'Correct!'}
                  </div>
                  <div style={{ color:'#8b949e', fontSize:12.5, fontFamily:"'DM Sans',sans-serif", marginTop:2 }}>
                    Query validated successfully.
                  </div>
                </div>
              </div>
            )}

            {/* Query plan (EXPLAIN ANALYZE) */}
            {(plan || planLoading) && (
              <div role="region" aria-label="Query plan" aria-live="polite" style={{ margin:14 }}>
                <div style={{ color:'#58a6ff', fontSize:11, fontWeight:700, textTransform:'uppercase',
                               letterSpacing:.5, marginBottom:6, fontFamily:"'DM Sans',sans-serif",
                               display:'flex', alignItems:'center', gap:6 }}>
                  <Icon.Zap s={12} /> Query Plan
                  {plan && plan.runtimeMs != null && (
                    <span style={{ color:'#8b949e', fontWeight:500 }}>· {plan.runtimeMs}ms</span>
                  )}
                </div>
                {planLoading && (
                  <div style={{ padding:'12px 14px', color:'#8b949e', fontSize:12.5,
                                 fontFamily:"'DM Sans',sans-serif" }}>Running EXPLAIN ANALYZE…</div>
                )}
                {plan && plan.success && (
                  <pre style={{ margin:0, padding:'12px 14px', background:'#0d1117', border:'1px solid #21262d',
                                 borderRadius:8, color:'#c9d1d9', fontFamily:"'JetBrains Mono',monospace",
                                 fontSize:12, lineHeight:1.6, whiteSpace:'pre', overflowX:'auto' }}>
                    {plan.plan}
                  </pre>
                )}
                {plan && !plan.success && (
                  <div style={{ padding:'12px 14px', background:'#f8514910', border:'1px solid #f8514930',
                                 borderRadius:8, color:'#f85149', fontFamily:"'JetBrains Mono',monospace",
                                 fontSize:12.5, lineHeight:1.6 }}>
                    {friendlyError(plan.error)}
                  </div>
                )}
                <div style={{ color:'#7d8590', fontSize:11.5, marginTop:6,
                               fontFamily:"'DM Sans',sans-serif", lineHeight:1.5 }}>
                  Tip: look for <strong style={{color:'#8b949e'}}>Seq Scan</strong> (full table read) vs{' '}
                  <strong style={{color:'#8b949e'}}>Index Scan</strong>, and the{' '}
                  <strong style={{color:'#8b949e'}}>actual time</strong> on each node.
                </div>
              </div>
            )}

            {/* Results table */}
            {result?.success && result.rows.length > 0 && (
              <DataTable columns={result.columns} rows={result.rows} />
            )}
            {result?.success && result.rows.length === 0 && (
              <div style={{ padding:'24px 16px', color:'#8b949e', fontSize:13, fontFamily:"'DM Sans',sans-serif" }}>
                Query ran successfully · 0 rows returned.
              </div>
            )}
            {result && !result.success && (
              <div style={{ margin:14, padding:'14px 16px', background:'#f8514910', border:'1px solid #f8514930',
                             borderRadius:8, color:'#f85149', fontFamily:"'JetBrains Mono',monospace",
                             fontSize:12.5, lineHeight:1.7 }}>
                {friendlyError(result.error)}
              </div>
            )}
            {!result && (
              <div style={{ padding:'24px 16px', color:'#7d8590', fontSize:13, fontFamily:"'DM Sans',sans-serif", lineHeight:1.8 }}>
                Run your query to see results here.<br/>
                <span style={{ fontSize:12 }}>Tip: Ctrl+Enter runs the query</span>
              </div>
            )}
          </div>
        </div>
      </div>

      <style>{`
        button:focus-visible, [tabindex]:focus-visible, a:focus-visible {
          outline:2px solid #58a6ff; outline-offset:2px; border-radius:4px;
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after { animation-duration:0.001ms !important; transition-duration:0.001ms !important; }
        }
        .ex-note { color:#7d8590; font-size:12.5px; margin-top:8px; }
        code { background:#21262d; padding:1px 5px; border-radius:4px;
               font-family:'JetBrains Mono',monospace; font-size:12.5px; color:#a5d6ff; }
        strong { color:#e6edf3; } em { color:#8b949e; }
        p { margin:0 0 10px; } h4 { margin:14px 0 6px; color:#8b949e; font-size:11px; text-transform:uppercase; letter-spacing:.5px; }
      `}</style>
    </div>
  );
}

Object.assign(window, { ExerciseLab });
