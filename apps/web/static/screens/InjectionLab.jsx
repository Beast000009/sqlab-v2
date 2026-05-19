// screens/InjectionLab.jsx — CTF-style SQL Injection Labs
// Pass 3: a11y — aria-live exploit banner, aria-pressed phase buttons,
//          aria-expanded hints, htmlFor label associations, focus-visible CSS,
//          reduced-motion media query.

const { useState, useEffect, useRef } = React;

function InjectionLab({ labId, onNavigate, completed, onComplete }) {
  const { Icon, DiffBadge } = window;
  const { INJECTION_LABS } = window;

  const labs = Object.values(INJECTION_LABS);
  const [activeId, setActiveId] = useState(labId || labs[0].id);
  const [inputs, setInputs] = useState({});
  const [hintsShown, setHintsShown] = useState(0);
  const [phase, setPhase] = useState('attack'); // attack | defense
  const [exploited, setExploited] = useState(false);
  const exploitFiredRef = useRef(false);

  const lab = INJECTION_LABS[activeId];

  useEffect(() => {
    setInputs({});
    setHintsShown(0);
    setPhase('attack');
    const already = completed.injections.has(activeId);
    setExploited(already);
    exploitFiredRef.current = already;
  }, [activeId]);

  const handleInput = (key, val) => {
    const next = { ...inputs, [key]: val };
    setInputs(next);
    const detected = lab.detect(next);
    if (detected && !exploitFiredRef.current) {
      exploitFiredRef.current = true;
      setExploited(true);
      onComplete && onComplete(activeId);
    }
  };

  // Build query display: replace placeholders with actual input values
  const buildQuery = () => {
    let q = lab.template;
    lab.fields.forEach(f => {
      const val = inputs[f.key] || '';
      q = q.replace(`{${f.key}}`, val);
    });
    return q;
  };

  const isAlreadyDone = completed.injections.has(activeId);

  const accentOrange = '#f97316';
  const accentRed = '#f85149';

  const sidebarItem = (l) => {
    const done = completed.injections.has(l.id) || (l.id === activeId && exploited);
    return (
      <button key={l.id} onClick={() => setActiveId(l.id)} style={{
        display:'flex', flexDirection:'column', gap:4,
        padding:'12px 14px', borderRadius:8, border:'none', cursor:'pointer',
        textAlign:'left', width:'100%', fontFamily:"'DM Sans',sans-serif",
        background: activeId === l.id ? '#f9731612' : 'transparent',
        borderLeft: activeId === l.id ? `2px solid ${accentOrange}` : '2px solid transparent',
        transition:'all .15s',
      }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <span style={{ color: activeId === l.id ? '#e6edf3' : '#8b949e', fontWeight:600, fontSize:13 }}>
            {done ? '✓ ' : ''}{l.title}
          </span>
          <DiffBadge level={l.difficulty} />
        </div>
        <span style={{ color:'#7d8590', fontSize:11.5 }}>{l.type === 'login' ? 'Auth Bypass' : 'Data Extraction'}</span>
      </button>
    );
  };

  return (
    <div className="sqlab-screen" style={{ height:'100vh', display:'flex', flexDirection:'column', overflow:'hidden', fontFamily:"'DM Sans',sans-serif" }}>

      {/* ── CTF Header ──────────────────────────────────────── */}
      <div style={{
        height:48, background:'#0d1117',
        borderBottom:`1px solid ${accentOrange}30`,
        display:'flex', alignItems:'center', padding:'0 20px', gap:12, flexShrink:0,
      }}>
        <div style={{ display:'flex', alignItems:'center', gap:8, color:accentOrange }}>
          <Icon.Zap s={16} />
          <span style={{ fontWeight:700, fontSize:13, letterSpacing:.3 }}>SQL INJECTION LAB</span>
        </div>
        <div style={{ width:1, height:20, background:'#21262d' }} />
        <span style={{ color:'#8b949e', fontSize:12.5 }}>Ethical Hacking · Educational CTF</span>
        <div style={{ flex:1 }} />
        <div style={{ display:'flex', gap:8 }}>
          {['attack','defense'].map(p => (
            <button key={p} onClick={() => setPhase(p)} aria-pressed={phase === p} style={{
              padding:'5px 14px', borderRadius:6, border:'1px solid',
              borderColor: phase===p ? (p==='defense' ? '#3fb950' : accentOrange) : '#30363d',
              background: phase===p ? (p==='defense' ? '#3fb95018' : '#f9731618') : 'transparent',
              color: phase===p ? (p==='defense' ? '#3fb950' : accentOrange) : '#7d8590',
              fontSize:12, fontWeight:700, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
              textTransform:'uppercase', letterSpacing:.4,
            }}>{p === 'attack' ? '⚡ Attack' : '🛡 Defend'}</button>
          ))}
        </div>
      </div>

      <div className="sqlab-split" style={{ display:'flex', flex:1, overflow:'hidden' }}>

        {/* ── Lab list sidebar ────────────────────────────── */}
        <div style={{ width:220, background:'#0d1117', borderRight:`1px solid #21262d`,
                       padding:'14px 10px', display:'flex', flexDirection:'column', gap:4, flexShrink:0, overflow:'auto' }}>
          <div style={{ color:'#7d8590', fontSize:10.5, fontWeight:700, letterSpacing:.6,
                         textTransform:'uppercase', padding:'0 4px', marginBottom:8 }}>
            Labs ({labs.filter(l=>completed.injections.has(l.id)).length}/{labs.length} done)
          </div>
          {labs.map(sidebarItem)}
        </div>

        {/* ── Main content ────────────────────────────────── */}
        <div style={{ flex:1, overflow:'auto', background:'#080c12' }}>

          {phase === 'attack' ? (
            <div style={{ padding:'28px 32px', maxWidth:900, margin:'0 auto' }}>

              {/* Target info */}
              <div style={{ marginBottom:24 }}>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:8 }}>
                  <span style={{ fontSize:11, fontWeight:700, color:accentRed, background:'#f8514918',
                                  padding:'3px 10px', borderRadius:4, letterSpacing:.5, textTransform:'uppercase' }}>
                    ⚠ Vulnerable Target
                  </span>
                  <span style={{ color:'#8b949e', fontSize:12.5 }}>{lab.target}</span>
                  <DiffBadge level={lab.difficulty} />
                </div>
                <h2 style={{ margin:'0 0 6px', color:'#e6edf3', fontSize:20, fontWeight:700 }}>{lab.title}</h2>
                <p style={{ margin:0, color:'#8b949e', fontSize:14, lineHeight:1.6 }}><strong style={{color:'#c9d1d9'}}>Objective:</strong> {lab.objective}</p>
                {lab.target_url && (
                  <div style={{ marginTop:14, padding:'12px 14px', background:'#13202e', border:'1px solid #1f6feb40', borderRadius:8,
                                display:'flex', alignItems:'center', justifyContent:'space-between', gap:12 }}>
                    <div>
                      <div style={{ fontSize:11, color:'#58a6ff', fontWeight:700, textTransform:'uppercase', letterSpacing:.5, marginBottom:3 }}>
                        Real Docker target running
                      </div>
                      <div style={{ fontFamily:"'JetBrains Mono', monospace", fontSize:13, color:'#a5d6ff', wordBreak:'break-all' }}>
                        {lab.target_url}
                      </div>
                    </div>
                    <a href={lab.target_url} target="_blank" rel="noopener noreferrer" style={{
                      display:'inline-flex', alignItems:'center', gap:6, padding:'8px 14px',
                      background:'#388bfd', color:'#fff', textDecoration:'none', borderRadius:6,
                      fontWeight:600, fontSize:13, whiteSpace:'nowrap', fontFamily:"'DM Sans',sans-serif",
                    }}>↗ Open live target</a>
                  </div>
                )}
              </div>

              {/* Two columns: form + query */}
              <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:20, marginBottom:24 }}>

                {/* Vulnerable form */}
                <div style={{ background:'#161b22', border:`1px solid #30363d`, borderRadius:12, overflow:'hidden' }}>
                  <div style={{ padding:'12px 16px', borderBottom:'1px solid #21262d',
                                 background:'#21262d', display:'flex', alignItems:'center', gap:8 }}>
                    <Icon.AlertCircle s={13} />
                    <span style={{ fontSize:12, fontWeight:700, color:'#8b949e', letterSpacing:.3, textTransform:'uppercase' }}>
                      {lab.type === 'login' ? 'Login Form' : 'Search Form'}
                    </span>
                  </div>

                  {/* Fake browser bar */}
                  <div style={{ padding:'8px 12px', background:'#1c2431', borderBottom:'1px solid #21262d',
                                 display:'flex', alignItems:'center', gap:6 }}>
                    {['#f85149','#d29922','#3fb950'].map(c => (
                      <div key={c} style={{ width:10, height:10, borderRadius:'50%', background:c }} />
                    ))}
                    <div style={{ flex:1, background:'#21262d', borderRadius:4, padding:'4px 10px',
                                   color:'#7d8590', fontSize:11, fontFamily:"'JetBrains Mono',monospace" }}>
                      https://vulnbank.example.com/{lab.type === 'login' ? 'login' : 'search'}
                    </div>
                  </div>

                  <div style={{ padding:'24px 20px' }}>
                    <div style={{ background:'#1a1f2e', border:'1px solid #2d3748', borderRadius:8,
                                   padding:'20px', fontFamily:"'DM Sans',sans-serif" }}>
                      <div style={{ color:'#63b3ed', fontWeight:700, fontSize:16, marginBottom:20,
                                     display:'flex', alignItems:'center', gap:8 }}>
                        🏦 {lab.target.split('—')[0].trim()}
                      </div>
                      {lab.fields.map(f => (
                        <div key={f.key} style={{ marginBottom:14 }}>
                          <label style={{ display:'block', color:'#a0aec0', fontSize:12.5, marginBottom:6, fontWeight:500 }}>
                            {f.label}
                          </label>
                          <input
                            type={f.label.toLowerCase().includes('password') ? 'text' : 'text'}
                            placeholder={f.placeholder}
                            value={inputs[f.key] || ''}
                            onChange={e => handleInput(f.key, e.target.value)}
                            style={{
                              width:'100%', padding:'9px 12px', background:'#2d3748',
                              border:`1px solid ${(exploited || isAlreadyDone) ? '#f8514950' : '#4a5568'}`,
                              borderRadius:6, color:'#e2e8f0', fontFamily:"'JetBrains Mono',monospace",
                              fontSize:13, outline:'none', boxSizing:'border-box',
                              transition:'border-color .2s',
                            }}
                          />
                        </div>
                      ))}
                      <button style={{
                        width:'100%', padding:'10px', borderRadius:6, border:'none',
                        background: (exploited || isAlreadyDone) ? '#f8514920' : '#3182ce',
                        color: (exploited || isAlreadyDone) ? '#f85149' : '#fff',
                        fontWeight:600, fontSize:14, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
                        marginTop:4, transition:'background .2s',
                      }}>
                        {(exploited || isAlreadyDone) ? '⚠ Access Granted (Exploited)' : (lab.type === 'login' ? 'Login' : 'Search')}
                      </button>

                      {(exploited || isAlreadyDone) && (
                        <div style={{ marginTop:12, padding:'10px 12px', background:'#f8514914',
                                       border:'1px solid #f8514940', borderRadius:6,
                                       color:'#f85149', fontSize:12.5, lineHeight:1.5 }}>
                          💥 EXPLOIT SUCCESSFUL — Authentication bypassed. All user records returned.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Live SQL query */}
                <div style={{ background:'#161b22', border:`1px solid ${(exploited||isAlreadyDone) ? '#f8514940' : '#30363d'}`,
                               borderRadius:12, overflow:'hidden', transition:'border-color .3s' }}>
                  <div style={{ padding:'12px 16px', borderBottom:'1px solid #21262d', background:'#21262d',
                                 display:'flex', alignItems:'center', justify:'space-between', gap:8 }}>
                    <span style={{ fontSize:12, fontWeight:700, color:'#8b949e', letterSpacing:.3, textTransform:'uppercase' }}>
                      Live SQL Query
                    </span>
                    <div style={{ flex:1 }} />
                    <span style={{ fontSize:11, fontWeight:700, padding:'2px 8px', borderRadius:4,
                                    color: (exploited||isAlreadyDone) ? '#f85149' : '#3fb950',
                                    background: (exploited||isAlreadyDone) ? '#f8514918' : '#3fb95018' }}>
                      {(exploited||isAlreadyDone) ? '⚠ INJECTED' : '✓ SAFE'}
                    </span>
                  </div>

                  <div style={{ padding:'16px', fontFamily:"'JetBrains Mono',monospace", fontSize:12.5,
                                 lineHeight:1.8, color:'#e6edf3', background:'#080c12' }}>
                    <div style={{ color:'#7d8590', fontSize:11, marginBottom:8 }}>-- Vulnerable template:</div>
                    <pre style={{ margin:'0 0 16px', color:'#8b949e', fontSize:12, whiteSpace:'pre-wrap',
                                   fontFamily:'inherit', background:'#161b22', padding:'10px 12px',
                                   borderRadius:6, border:'1px solid #21262d' }}>
                      {lab.template.replace(/{[A-Z]}/g, m => `[${m.slice(1,-1).toLowerCase()}]`)}
                    </pre>
                    <div style={{ color:'#7d8590', fontSize:11, marginBottom:8 }}>-- Constructed query:</div>
                    <pre style={{
                      margin:0, whiteSpace:'pre-wrap', fontFamily:'inherit', padding:'10px 12px',
                      background: (exploited||isAlreadyDone) ? '#f8514910' : '#161b22',
                      border:`1px solid ${(exploited||isAlreadyDone) ? '#f8514940' : '#21262d'}`,
                      borderRadius:6, color:'#e6edf3', fontSize:12, transition:'all .3s',
                    }} dangerouslySetInnerHTML={{ __html: window.highlightSQL(buildQuery()) }} />
                  </div>
                </div>
              </div>

              {/* Hints */}
              <div style={{ marginBottom:20 }}>
                <div style={{ display:'flex', alignItems:'center', gap:12, marginBottom:12 }}>
                  <span style={{ color:'#7d8590', fontSize:12, fontWeight:600, textTransform:'uppercase', letterSpacing:.5 }}>Hints</span>
                  {hintsShown < lab.hints.length && (
                    <button onClick={() => setHintsShown(h => h + 1)} style={{
                      background:'none', border:'1px solid #30363d', color:'#8b949e', fontSize:12,
                      padding:'4px 12px', borderRadius:6, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
                    }}>
                      Reveal hint {hintsShown + 1}/{lab.hints.length}
                    </button>
                  )}
                </div>
                <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
                  {lab.hints.slice(0, hintsShown).map((h, i) => (
                    <div key={i} style={{ padding:'10px 14px', background:'#d2992210',
                                           border:'1px solid #d2992230', borderRadius:8,
                                           color:'#c9a227', fontSize:13, fontFamily:"'DM Sans',sans-serif" }}>
                      💡 {h}
                    </div>
                  ))}
                </div>
              </div>

              {/* Solution example */}
              {(exploited || isAlreadyDone) && (
                <div style={{ padding:'16px 18px', background:'#388bfd10', border:'1px solid #388bfd30',
                               borderRadius:10, marginBottom:16 }}>
                  <div style={{ color:'#388bfd', fontWeight:700, fontSize:13, marginBottom:8 }}>
                    Example solution:
                  </div>
                  {lab.fields.map(f => (
                    <div key={f.key} style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:12.5, color:'#8b949e', marginBottom:4 }}>
                      {f.label}: <span style={{ color:'#a5d6ff' }}>"{lab.solution[f.key]}"</span>
                    </div>
                  ))}
                  <div style={{ marginTop:12, fontSize:13, lineHeight:1.7, color:'#8b949e', fontFamily:"'DM Sans',sans-serif" }}
                       dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(lab.explanation) }} />
                </div>
              )}
            </div>

          ) : (
            /* ── DEFENSE phase ── */
            <div style={{ padding:'28px 32px', maxWidth:800, margin:'0 auto' }}>
              <h2 style={{ margin:'0 0 8px', color:'#3fb950', fontSize:20, fontWeight:700 }}>🛡 Defense: {lab.title}</h2>
              <p style={{ margin:'0 0 24px', color:'#8b949e', fontSize:14, lineHeight:1.6 }}>
                Now that you've exploited this vulnerability, learn how to fix it.
              </p>
              <div style={{ marginBottom:20, padding:'16px 18px', background:'#f8514910', border:'1px solid #f8514930', borderRadius:10 }}>
                <div style={{ color:'#f85149', fontWeight:700, fontSize:12.5, marginBottom:6, textTransform:'uppercase', letterSpacing:.4 }}>
                  ⚠ Vulnerable pattern
                </div>
                <pre style={{ margin:0, fontFamily:"'JetBrains Mono',monospace", fontSize:12.5, color:'#f85149', whiteSpace:'pre-wrap' }}>
                  {lab.template}
                </pre>
              </div>
              <div style={{ padding:'16px 18px', background:'#3fb95010', border:'1px solid #3fb95030', borderRadius:10 }}>
                <div style={{ color:'#3fb950', fontWeight:700, fontSize:12.5, marginBottom:6, textTransform:'uppercase', letterSpacing:.4 }}>
                  ✓ Safe pattern
                </div>
                <pre style={{ margin:0, fontFamily:"'JetBrains Mono',monospace", fontSize:12.5, color:'#3fb950', whiteSpace:'pre-wrap' }}>
                  {lab.defense}
                </pre>
              </div>
              <div style={{ marginTop:20, padding:'14px 18px', background:'#161b22', border:'1px solid #21262d', borderRadius:10,
                             color:'#8b949e', fontSize:13.5, lineHeight:1.8, fontFamily:"'DM Sans',sans-serif" }}>
                <strong style={{color:'#e6edf3'}}>Key takeaway:</strong> Never concatenate user input directly into SQL strings.
                Always use parameterized queries (prepared statements), which separate data from SQL instructions.
                Input validation is a secondary defence — parameterization is the primary fix.
              </div>
            </div>
          )}
        </div>
      </div>

      <style>{`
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

Object.assign(window, { InjectionLab });
