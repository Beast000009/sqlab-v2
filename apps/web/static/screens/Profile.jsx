// screens/Profile.jsx

function Profile({ userName, onNavigate, completed }) {
  const { CURRICULUM, EXERCISES, CHALLENGES, INJECTION_LABS } = window;
  const { DiffBadge, Icon } = window;

  const totalEx  = Object.keys(EXERCISES).length;
  const totalCh  = CHALLENGES.length;
  const totalInj = Object.keys(INJECTION_LABS).length;
  const doneEx   = completed.exercises.size;
  const doneCh   = completed.challenges.size;
  const doneInj  = completed.injections.size;

  const ProgRow = ({ label, done, total, accent }) => (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:'flex', justifyContent:'space-between', marginBottom:6 }}>
        <span style={{ color:'#8b949e', fontSize:13, fontFamily:"'DM Sans',sans-serif" }}>{label}</span>
        <span style={{ color: accent, fontSize:13, fontWeight:600, fontFamily:"'DM Sans',sans-serif" }}>
          {done} / {total}
        </span>
      </div>
      <div style={{ height:5, background:'#21262d', borderRadius:99, overflow:'hidden' }}>
        <div style={{ width:`${total > 0 ? Math.round(done/total*100) : 0}%`, height:'100%',
                       background: accent, borderRadius:99, transition:'width .6s' }} />
      </div>
    </div>
  );

  const completedExList = Object.values(EXERCISES).filter(ex => completed.exercises.has(ex.id));
  const completedChList = CHALLENGES.filter(ch => completed.challenges.has(ch.id));
  const completedInjList = Object.values(INJECTION_LABS).filter(l => completed.injections.has(l.id));

  const card = { background:'#161b22', border:'1px solid #21262d', borderRadius:12, padding:'22px' };

  return (
    <div style={{ height:'100%', overflow:'auto', fontFamily:"'DM Sans',sans-serif" }}>
      <div style={{ padding:'32px 36px', maxWidth:800, margin:'0 auto' }}>

        {/* Profile card */}
        <div style={{ ...card, display:'flex', alignItems:'center', gap:20, marginBottom:24 }}>
          <div style={{ width:64, height:64, borderRadius:'50%', background:'linear-gradient(135deg,#388bfd,#1f6feb)',
                         display:'flex', alignItems:'center', justifyContent:'center',
                         color:'#fff', fontWeight:800, fontSize:26, flexShrink:0 }}>
            {(userName || 'A')[0].toUpperCase()}
          </div>
          <div style={{ flex:1 }}>
            <div style={{ color:'#e6edf3', fontWeight:700, fontSize:20, marginBottom:3 }}>{userName || 'Alex'}</div>
            <div style={{ color:'#8b949e', fontSize:13 }}>SQL Learner · Joined today</div>
          </div>
          <div style={{ display:'flex', gap:20 }}>
            {[
              { val: doneEx + doneCh + doneInj, label:'Total Solved' },
              { val: `${Math.round((doneEx + doneCh + doneInj) / (totalEx + totalCh + totalInj) * 100) || 0}%`, label:'Completion' },
            ].map(({ val, label }) => (
              <div key={label} style={{ textAlign:'center' }}>
                <div style={{ color:'#388bfd', fontSize:24, fontWeight:700 }}>{val}</div>
                <div style={{ color:'#7d8590', fontSize:11.5 }}>{label}</div>
              </div>
            ))}
          </div>
        </div>

        {/* Progress */}
        <div style={{ ...card, marginBottom:24 }}>
          <h2 style={{ margin:'0 0 20px', color:'#e6edf3', fontSize:16, fontWeight:700 }}>Progress</h2>
          <ProgRow label="SQL Exercises"     done={doneEx}  total={totalEx}  accent="#388bfd" />
          <ProgRow label="Challenges"        done={doneCh}  total={totalCh}  accent="#3fb950" />
          <ProgRow label="Injection Labs"    done={doneInj} total={totalInj} accent="#f97316" />
        </div>

        {/* Completed items */}
        {(completedExList.length + completedChList.length + completedInjList.length) === 0 ? (
          <div style={{ ...card, textAlign:'center', padding:'48px', color:'#7d8590' }}>
            <div style={{ fontSize:32, marginBottom:12 }}>📋</div>
            <div style={{ fontSize:14, marginBottom:8 }}>No items completed yet</div>
            <button onClick={() => onNavigate('curriculum')} style={{
              padding:'9px 20px', background:'#388bfd', border:'none', borderRadius:8,
              color:'#fff', fontSize:13, fontWeight:600, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
            }}>Start Learning →</button>
          </div>
        ) : (
          <div style={{ display:'flex', flexDirection:'column', gap:12 }}>

            {completedExList.length > 0 && (
              <div style={card}>
                <h3 style={{ margin:'0 0 14px', color:'#8b949e', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5 }}>
                  Exercises ({completedExList.length})
                </h3>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {completedExList.map(ex => (
                    <div key={ex.id} style={{ display:'flex', alignItems:'center', gap:12,
                                               padding:'9px 12px', background:'#3fb95010',
                                               border:'1px solid #3fb95020', borderRadius:7 }}>
                      <Icon.Check s={14} />
                      <span style={{ color:'#e6edf3', fontSize:13.5, flex:1 }}>{ex.title}</span>
                      <DiffBadge level={ex.difficulty} />
                      <span style={{ color:'#7d8590', fontSize:11.5 }}>{ex.topic}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {completedChList.length > 0 && (
              <div style={card}>
                <h3 style={{ margin:'0 0 14px', color:'#8b949e', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5 }}>
                  Challenges ({completedChList.length})
                </h3>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {completedChList.map(ch => (
                    <div key={ch.id} style={{ display:'flex', alignItems:'center', gap:12,
                                               padding:'9px 12px', background:'#3fb95010',
                                               border:'1px solid #3fb95020', borderRadius:7 }}>
                      <Icon.Check s={14} />
                      <span style={{ color:'#e6edf3', fontSize:13.5, flex:1 }}>{ch.title}</span>
                      <DiffBadge level={ch.difficulty} />
                    </div>
                  ))}
                </div>
              </div>
            )}

            {completedInjList.length > 0 && (
              <div style={card}>
                <h3 style={{ margin:'0 0 14px', color:'#f97316', fontSize:11, fontWeight:700, textTransform:'uppercase', letterSpacing:.5 }}>
                  Injection Labs ({completedInjList.length})
                </h3>
                <div style={{ display:'flex', flexDirection:'column', gap:6 }}>
                  {completedInjList.map(lab => (
                    <div key={lab.id} style={{ display:'flex', alignItems:'center', gap:12,
                                                padding:'9px 12px', background:'#f9731610',
                                                border:'1px solid #f9731620', borderRadius:7 }}>
                      <span style={{ color:'#f97316' }}>⚡</span>
                      <span style={{ color:'#e6edf3', fontSize:13.5, flex:1 }}>{lab.title}</span>
                      <DiffBadge level={lab.difficulty} />
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

Object.assign(window, { Profile });
