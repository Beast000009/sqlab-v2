// screens/Onboarding.jsx — with mini SQL challenge (Step 2)

const { useState } = React;

function Onboarding({ onComplete }) {
  const [step, setStep]       = useState(0);
  const [name, setName]       = useState('');
  const [track, setTrack]     = useState(null);
  const [miniCode, setMiniCode] = useState('SELECT ');
  const [miniResult, setMiniResult] = useState(null);
  const [miniWon, setMiniWon]   = useState(false);

  const runMini = async () => {
    if (!window.sqlEngine) { onComplete(name, track); return; }
    const res = await window.sqlEngine.execute(miniCode);
    setMiniResult(res);
    if (res.success && res.rows.length === 7) setMiniWon(true);
  };

  const Dot = ({ i }) => (
    <div style={{ width: i===step ? 22 : 7, height:7, borderRadius:99,
                   background: i===step ? '#388bfd' : '#30363d', transition:'all .3s' }} />
  );

  const card = {
    background:'#0d1117', border:'1px solid #21262d', borderRadius:16,
    padding:'44px 48px', maxWidth:540, width:'100%',
  };

  const inputStyle = {
    width:'100%', padding:'11px 15px', background:'#161b22',
    border:'1px solid #30363d', borderRadius:8, color:'#e6edf3',
    fontFamily:"'DM Sans',sans-serif", fontSize:15, outline:'none', boxSizing:'border-box',
  };

  const primaryBtn = (disabled) => ({
    padding:'11px 26px', background: disabled ? '#21262d' : '#388bfd',
    color: disabled ? '#7d8590' : '#fff', border:'none', borderRadius:8,
    fontFamily:"'DM Sans',sans-serif", fontWeight:600, fontSize:15,
    cursor: disabled ? 'default' : 'pointer', transition:'background .15s',
  });

  const steps = [
    /* Step 0 — Welcome */
    <div key="0" style={card}>
      <div style={{ width:48, height:48, borderRadius:12, background:'linear-gradient(135deg,#388bfd,#1f6feb)',
                     display:'flex', alignItems:'center', justifyContent:'center',
                     color:'#fff', fontWeight:800, fontSize:18, fontFamily:"'DM Sans',sans-serif",
                     marginBottom:24 }}>SQ</div>
      <h1 style={{ margin:'0 0 10px', color:'#e6edf3', fontSize:26, fontWeight:700,
                    fontFamily:"'DM Sans',sans-serif", lineHeight:1.2 }}>
        Welcome to <span style={{ color:'#388bfd' }}>SQLab</span>
      </h1>
      <p style={{ margin:'0 0 28px', color:'#8b949e', fontSize:14.5, lineHeight:1.65,
                   fontFamily:"'DM Sans',sans-serif" }}>
        Learn SQL and SQL injection through interactive exercises, real-time query execution,
        and ethical hacking labs — from beginner to advanced.
      </p>
      <div style={{ marginBottom:24 }}>
        <label style={{ display:'block', color:'#8b949e', fontSize:12, fontWeight:700,
                         letterSpacing:.5, textTransform:'uppercase', marginBottom:8,
                         fontFamily:"'DM Sans',sans-serif" }}>Your name</label>
        <input style={inputStyle} placeholder="Enter your name…" value={name}
          onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key==='Enter' && name.trim() && setStep(1)} autoFocus />
      </div>
      <button onClick={() => setStep(1)} disabled={!name.trim()} style={primaryBtn(!name.trim())}>
        Get Started →
      </button>
    </div>,

    /* Step 1 — Choose path */
    <div key="1" style={card}>
      <div style={{ color:'#8b949e', fontSize:12.5, fontWeight:600, letterSpacing:.4,
                     textTransform:'uppercase', marginBottom:6, fontFamily:"'DM Sans',sans-serif" }}>
        Hi {name} 👋
      </div>
      <h2 style={{ margin:'0 0 8px', color:'#e6edf3', fontSize:22, fontWeight:700,
                    fontFamily:"'DM Sans',sans-serif" }}>Where do you want to start?</h2>
      <p style={{ margin:'0 0 24px', color:'#8b949e', fontSize:13.5, lineHeight:1.6,
                   fontFamily:"'DM Sans',sans-serif" }}>
        You can always switch tracks from the sidebar. Both paths are always available.
      </p>

      <div style={{ display:'flex', flexDirection:'column', gap:10, marginBottom:24 }}>
        {(() => {
          const tracks = (window.CURRICULUM && window.CURRICULUM.tracks) || [];
          const countLessons = (t) => (t.modules || []).reduce((a,m)=>a + (m.lessons||[]).length, 0);
          const countByType = (t, type) => (t.modules || []).reduce((a,m)=>a + (m.lessons||[]).filter(l=>l.type===type).length, 0);
          const sqlTrack = tracks.find(t => t.id === 'sql')   || { modules: [] };
          const secTrack = tracks.find(t => t.id === 'sec')   || { modules: [] };
          const sqlTotal = countLessons(sqlTrack);
          const secLessons = countByType(secTrack, 'theory');
          const secLabs    = countByType(secTrack, 'injection');
          return [
            { id:'sql', accent:'#388bfd', label:'SQL Fundamentals', icon:'📊',
              desc:'SELECT, WHERE, JOIN, GROUP BY, subqueries — the full toolkit',
              tag: `${sqlTotal} lessons · Beginner → Advanced` },
            { id:'sec', accent:'#f97316', label:'SQL Security & Injection', icon:'⚡',
              desc:'SQL injection attacks, CTF-style labs, and how to defend your code',
              tag: `${secLessons} lessons + ${secLabs} CTF labs · Security focus` },
          ];
        })().map(({ id, accent, label, icon, desc, tag }) => (
          <button key={label} onClick={() => { setTrack(id); setStep(2); }} style={{
            display:'flex', alignItems:'flex-start', gap:14, padding:'16px 18px',
            background:'#161b22', border:'1px solid #30363d', borderRadius:10,
            cursor:'pointer', textAlign:'left', transition:'all .15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor=accent; e.currentTarget.style.background='#1c2431'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='#30363d'; e.currentTarget.style.background='#161b22'; }}
          >
            <div style={{ fontSize:26, flexShrink:0, lineHeight:1, marginTop:2 }}>{icon}</div>
            <div>
              <div style={{ color:'#e6edf3', fontWeight:600, fontSize:14.5,
                             fontFamily:"'DM Sans',sans-serif", marginBottom:3 }}>{label}</div>
              <div style={{ color:'#8b949e', fontSize:13, lineHeight:1.5,
                             fontFamily:"'DM Sans',sans-serif", marginBottom:5 }}>{desc}</div>
              <div style={{ color:accent, fontSize:11.5, fontWeight:600,
                             fontFamily:"'DM Sans',sans-serif" }}>{tag}</div>
            </div>
          </button>
        ))}
      </div>
      <button onClick={() => setStep(2)} style={{
        ...primaryBtn(false), background:'transparent', color:'#7d8590',
        border:'none', padding:'6px 0', fontSize:13,
      }}>I'll explore on my own →</button>
    </div>,

    /* Step 2 — Mini SQL challenge */
    <div key="2" style={{ ...card, padding:'36px 44px' }}>
      <div style={{ display:'flex', alignItems:'center', gap:10, marginBottom:6 }}>
        <span style={{ background:'#388bfd18', color:'#388bfd', padding:'3px 10px',
                         borderRadius:4, fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5 }}>
          Quick Start
        </span>
      </div>
      <h2 style={{ margin:'0 0 8px', color:'#e6edf3', fontSize:20, fontWeight:700,
                    fontFamily:"'DM Sans',sans-serif" }}>Write your first SQL query</h2>
      <p style={{ margin:'0 0 18px', color:'#8b949e', fontSize:13.5, lineHeight:1.6,
                   fontFamily:"'DM Sans',sans-serif" }}>
        Retrieve all rows from the <code style={{ background:'#21262d', padding:'1px 5px', borderRadius:4,
          fontFamily:"'JetBrains Mono',monospace", fontSize:12.5, color:'#a5d6ff' }}>employees</code> table.
        The table has 7 rows — columns: <span style={{ fontFamily:"'JetBrains Mono',monospace", fontSize:11.5, color:'#8b949e' }}>
          id, name, dept_id, salary, hire_date, manager_id</span>
      </p>

      {/* Mini editor */}
      <div style={{ borderRadius:8, overflow:'hidden', border:'1px solid #30363d', marginBottom:12 }}>
        <SQLEditor value={miniCode} onChange={setMiniCode} height={90} onRun={runMini} />
      </div>

      {/* Mini result */}
      {miniResult && !miniWon && (
        <div style={{ padding:'9px 12px', background: miniResult.success ? '#d2992215' : '#f8514912',
                       border:`1px solid ${miniResult.success ? '#d2992230' : '#f8514930'}`,
                       borderRadius:7, marginBottom:12, fontSize:13, fontFamily:"'DM Sans',sans-serif",
                       color: miniResult.success ? '#d29922' : '#f85149' }}>
          {miniResult.success
            ? `Got ${miniResult.rows.length} rows — hint: use * to select all columns!`
            : `Error: ${miniResult.error?.slice(0,80)}`}
        </div>
      )}

      {miniWon && (
        <div style={{ padding:'12px 16px', background:'#3fb95015', border:'1px solid #3fb95030',
                       borderRadius:8, marginBottom:14, display:'flex', alignItems:'center', gap:12 }}>
          <span style={{ color:'#3fb950', fontSize:20 }}>✓</span>
          <div>
            <div style={{ color:'#3fb950', fontWeight:700, fontSize:14, fontFamily:"'DM Sans',sans-serif" }}>
              Correct! 7 employees retrieved.
            </div>
            <div style={{ color:'#8b949e', fontSize:12.5, fontFamily:"'DM Sans',sans-serif" }}>
              You just ran your first SQL query!
            </div>
          </div>
        </div>
      )}

      <div style={{ display:'flex', gap:10, alignItems:'center' }}>
        {!miniWon && (
          <button onClick={runMini} style={{ ...primaryBtn(false), padding:'9px 20px' }}>
            ▶ Run Query
          </button>
        )}
        <button onClick={() => onComplete(name, track)} style={{
          ...primaryBtn(false),
          padding:'9px 20px',
          background: miniWon ? '#388bfd' : '#21262d',
          color: miniWon ? '#fff' : '#8b949e',
        }}>
          {miniWon ? 'Go to Dashboard →' : 'Skip for now →'}
        </button>
      </div>

      {!miniWon && (
        <div style={{ marginTop:12, color:'#7d8590', fontSize:12, fontFamily:"'DM Sans',sans-serif" }}>
          Hint: <code style={{ background:'#161b22', padding:'1px 5px', borderRadius:3,
            fontFamily:"'JetBrains Mono',monospace", fontSize:11.5, color:'#8b949e' }}>
            SELECT * FROM employees;</code>
        </div>
      )}
    </div>,
  ];

  return (
    <div style={{ height:'100vh', display:'flex', flexDirection:'column',
                   alignItems:'center', justifyContent:'center', background:'#080c12', padding:24 }}>
      {/* Grid bg */}
      <div style={{ position:'fixed', inset:0, pointerEvents:'none',
                     backgroundImage:'linear-gradient(#21262d14 1px,transparent 1px),linear-gradient(90deg,#21262d14 1px,transparent 1px)',
                     backgroundSize:'40px 40px' }} />
      <div style={{ position:'relative', width:'100%', display:'flex', justifyContent:'center' }}>
        {steps[step]}
      </div>
      <div style={{ display:'flex', gap:8, marginTop:24, alignItems:'center' }}>
        <Dot i={0}/><Dot i={1}/><Dot i={2}/>
      </div>
    </div>
  );
}

Object.assign(window, { Onboarding });
