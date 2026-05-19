// screens/Curriculum.jsx

const { useState } = React;

function Curriculum({ onNavigate, completed, onOpenTheory }) {
  const { CURRICULUM, EXERCISES } = window;
  const { DiffBadge, Icon } = window;
  const [openModules, setOpenModules] = useState(() => {
    const s = new Set(); CURRICULUM.tracks[0].modules.forEach(m => s.add(m.id)); return s;
  });
  const [activeTrack, setActiveTrack] = useState(0);

  const track = CURRICULUM.tracks[activeTrack];

  const toggleModule = id => {
    setOpenModules(prev => { const s = new Set(prev); s.has(id) ? s.delete(id) : s.add(id); return s; });
  };

  const isDone = lesson =>
    (lesson.type === 'exercise' && completed.exercises.has(lesson.exerciseId)) ||
    (lesson.type === 'injection' && completed.injections.has(lesson.injectionId));

  const allInteractive = track.modules.flatMap(m => m.lessons).filter(l => l.type !== 'theory');
  const doneCount = allInteractive.filter(isDone).length;
  const pct = allInteractive.length > 0 ? Math.round(doneCount / allInteractive.length * 100) : 0;

  const handleLessonClick = lesson => {
    if (lesson.type === 'exercise') onNavigate('exercise', { exerciseId: lesson.exerciseId });
    else if (lesson.type === 'injection') onNavigate('injection', { injectionId: lesson.injectionId });
    else if (lesson.type === 'theory') onOpenTheory && onOpenTheory(lesson.id);
  };

  return (
    <div style={{ height:'100%', overflow:'auto', fontFamily:"'DM Sans',sans-serif" }}>
      {/* Track tabs */}
      <div style={{ background:'#0d1117', borderBottom:'1px solid #21262d', padding:'0 32px', position:'sticky', top:0, zIndex:10 }}>
        <div style={{ display:'flex', gap:0 }}>
          {CURRICULUM.tracks.map((t, i) => (
            <button key={t.id} onClick={() => setActiveTrack(i)} style={{
              padding:'16px 22px', background:'none', border:'none', cursor:'pointer',
              fontFamily:"'DM Sans',sans-serif", fontWeight:600, fontSize:14,
              color: activeTrack === i ? t.accent : '#8b949e',
              borderBottom: activeTrack === i ? `2px solid ${t.accent}` : '2px solid transparent',
              marginBottom:-1, transition:'color .15s',
            }}>{t.title}</button>
          ))}
        </div>
      </div>

      <div style={{ padding:'32px 36px', maxWidth:760, margin:'0 auto' }}>
        {/* Track header */}
        <div style={{ marginBottom:32 }}>
          <h1 style={{ margin:'0 0 6px', color:'#e6edf3', fontSize:22, fontWeight:700 }}>{track.title}</h1>
          <p style={{ margin:'0 0 16px', color:'#8b949e', fontSize:14, lineHeight:1.6 }}>{track.subtitle}</p>
          <div style={{ display:'flex', alignItems:'center', gap:12 }}>
            <div style={{ flex:1, height:5, background:'#21262d', borderRadius:99, overflow:'hidden' }}>
              <div style={{ width:`${pct}%`, height:'100%', background: track.accent, borderRadius:99, transition:'width .6s' }} />
            </div>
            <span style={{ color: track.accent, fontSize:13, fontWeight:600, flexShrink:0 }}>
              {doneCount} / {allInteractive.length} complete
            </span>
          </div>
        </div>

        {/* Modules */}
        <div style={{ display:'flex', flexDirection:'column', gap:10 }}>
          {track.modules.map((mod, modIdx) => {
            const open = openModules.has(mod.id);
            const modDone = mod.lessons.filter(isDone).length;

            return (
              <div key={mod.id} style={{ background:'#161b22', border:'1px solid #21262d', borderRadius:12, overflow:'hidden' }}>
                {/* Module header */}
                <button onClick={() => toggleModule(mod.id)} style={{
                  width:'100%', display:'flex', alignItems:'center', justifyContent:'space-between',
                  padding:'16px 20px', background:'none', border:'none', cursor:'pointer',
                  fontFamily:"'DM Sans',sans-serif",
                }}>
                  <div style={{ display:'flex', alignItems:'center', gap:12 }}>
                    <div style={{ width:28, height:28, borderRadius:7, background: track.accent+'18',
                                   color: track.accent, fontWeight:700, fontSize:13,
                                   display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                      {modIdx + 1}
                    </div>
                    <span style={{ color:'#e6edf3', fontWeight:600, fontSize:15 }}>{mod.title}</span>
                  </div>
                  <div style={{ display:'flex', alignItems:'center', gap:10 }}>
                    <span style={{ color:'#7d8590', fontSize:12 }}>{modDone}/{mod.lessons.length}</span>
                    <div style={{ color:'#8b949e', transform: open ? 'rotate(180deg)' : 'none', transition:'transform .2s' }}>
                      <Icon.ChevronDown s={14} />
                    </div>
                  </div>
                </button>

                {/* Lessons */}
                {open && (
                  <div style={{ borderTop:'1px solid #21262d' }}>
                    {mod.lessons.map((lesson, li) => {
                      const done = isDone(lesson);
                      const isTheory = lesson.type === 'theory';
                      const isClickable = true;

                      return (
                        <div key={lesson.id}
                          onClick={() => isClickable && handleLessonClick(lesson)}
                          style={{
                            display:'flex', alignItems:'center', gap:14,
                            padding:'13px 20px 13px 24px',
                            borderBottom: li < mod.lessons.length - 1 ? '1px solid #21262d' : 'none',
                            cursor: isClickable ? 'pointer' : 'default',
                            background:'transparent', transition:'background .12s',
                          }}
                          onMouseEnter={e => isClickable && (e.currentTarget.style.background = '#1c2431')}
                          onMouseLeave={e => (e.currentTarget.style.background = 'transparent')}
                        >
                          {/* Status icon */}
                          <div style={{
                            width:22, height:22, borderRadius:'50%', flexShrink:0,
                            background: done ? '#3fb95020' : '#21262d',
                            border: done ? '1.5px solid #3fb950' : '1.5px solid #30363d',
                            display:'flex', alignItems:'center', justifyContent:'center',
                            color: done ? '#3fb950' : '#7d8590',
                          }}>
                            {done ? <Icon.Check s={11} /> : (
                              isTheory
                                ? <span style={{ fontSize:9, fontWeight:700, color:'#7d8590' }}>T</span>
                                : <span style={{ width:6, height:6, borderRadius:'50%', background:'#7d8590', display:'block' }} />
                            )}
                          </div>

                          {/* Lesson info */}
                          <div style={{ flex:1 }}>
                            <span style={{ color: done ? '#8b949e' : '#e6edf3', fontSize:14, fontWeight:500 }}>
                              {lesson.title}
                            </span>
                          </div>

                          {/* Right labels */}
                          <div style={{ display:'flex', alignItems:'center', gap:8, flexShrink:0 }}>
                            {isTheory && (
                              <span style={{ fontSize:10.5, color:'#7d8590', background:'#21262d', padding:'2px 7px', borderRadius:4, fontWeight:600 }}>
                                THEORY
                              </span>
                            )}
                            {lesson.type === 'injection' && (
                              <span style={{ fontSize:10.5, color:'#f97316', background:'#f9731618', padding:'2px 7px', borderRadius:4, fontWeight:700, letterSpacing:.3 }}>
                                CTF
                              </span>
                            )}
                            {lesson.difficulty && <DiffBadge level={lesson.difficulty} />}
                            {isClickable && <Icon.ChevronRight s={13} />}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Curriculum });
