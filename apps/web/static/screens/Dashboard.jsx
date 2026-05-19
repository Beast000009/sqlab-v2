// screens/Dashboard.jsx

const { useState: useDState } = React;

function Dashboard({ userName, onNavigate, completed }) {
  const { DiffBadge, Icon } = window;
  const { CURRICULUM, EXERCISES, CHALLENGES } = window;

  const totalEx = Object.keys(EXERCISES).length;
  const totalCh = CHALLENGES.length;
  const doneEx  = completed.exercises.size;
  const doneCh  = completed.challenges.size;
  const doneInj = completed.injections.size;

  // SQL Skill Level — weighted score (easy=1, medium=2, hard=3 pts)
  const sqlScore = Array.from(completed.exercises).reduce((sum, id) => {
    const ex = EXERCISES[id];
    return sum + (ex ? (ex.difficulty === 'easy' ? 1 : ex.difficulty === 'medium' ? 2 : 3) : 1);
  }, 0) + Array.from(completed.challenges).length * 3;

  const LEVELS = [
    { label: 'Beginner',     min: 0,  color: '#8b949e', bg: '#21262d' },
    { label: 'Intermediate', min: 10, color: '#3fb950', bg: '#3fb95018' },
    { label: 'Advanced',     min: 30, color: '#388bfd', bg: '#388bfd18' },
    { label: 'Expert',       min: 60, color: '#d29922', bg: '#d2992218' },
  ];
  const currentLevel = [...LEVELS].reverse().find(l => sqlScore >= l.min) || LEVELS[0];
  const nextLevel    = LEVELS.find(l => l.min > sqlScore);
  const progressToNext = nextLevel
    ? Math.min(100, Math.round((sqlScore - currentLevel.min) / (nextLevel.min - currentLevel.min) * 100))
    : 100;

  // Find "continue" exercise (first incomplete exercise)
  const tracks = (CURRICULUM && CURRICULUM.tracks) || [];
  const allLessons = (tracks[0]?.modules || []).flatMap(m => m.lessons);
  const nextLesson = allLessons.find(l => l.type === 'exercise' && !completed.exercises.has(l.exerciseId));
  const nextEx = nextLesson ? EXERCISES[nextLesson.exerciseId] : null;

  const card = { background:'#161b22', border:'1px solid #21262d', borderRadius:12 };

  const statPill = (label, val, total, accent) => (
    <div style={{ ...card, padding:'16px 20px', flex:1 }}>
      <div style={{ color: accent, fontSize:26, fontWeight:700, fontFamily:"'DM Sans',sans-serif", lineHeight:1 }}>{val}</div>
      <div style={{ color:'#8b949e', fontSize:12, fontFamily:"'DM Sans',sans-serif", marginTop:4 }}>
        {label} <span style={{ color:'#7d8590' }}>/ {total}</span>
      </div>
    </div>
  );

  const ProgBar = ({ pct, accent }) => (
    <div style={{ height:4, background:'#21262d', borderRadius:99, overflow:'hidden' }}>
      <div style={{ width:`${pct}%`, height:'100%', background: accent, borderRadius:99, transition:'width .6s' }} />
    </div>
  );

  return (
    <div style={{ padding:'32px 36px', maxWidth:960, margin:'0 auto', fontFamily:"'DM Sans',sans-serif" }}>

      {/* Header */}
      <div style={{ marginBottom:32 }}>
        <h1 style={{ margin:'0 0 6px', color:'#e6edf3', fontSize:24, fontWeight:700 }}>
          {(doneEx + doneCh + doneInj) > 0 ? 'Welcome back' : 'Welcome'}, {userName} 👋
        </h1>
        <p style={{ margin:0, color:'#8b949e', fontSize:14 }}>
          {doneEx} exercise{doneEx!==1?'s':''} completed · {doneCh} challenge{doneCh!==1?'s':''} solved · {doneInj} injection lab{doneInj!==1?'s':''}
        </p>
      </div>

      {/* Stats row */}
      <div style={{ display:'flex', gap:12, marginBottom:28 }}>
        {statPill('Exercises', doneEx, totalEx, '#388bfd')}
        {statPill('Challenges', doneCh, totalCh, '#3fb950')}
        {statPill('Injection Labs', doneInj, Object.keys(window.INJECTION_LABS||{}).length, '#f97316')}
      </div>

      {/* SQL Skill Level */}
      <div style={{ marginBottom:28, padding:'18px 22px', background:'#161b22', border:'1px solid #21262d', borderRadius:12 }}>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:10 }}>
          <div style={{ display:'flex', alignItems:'center', gap:10 }}>
            <span style={{ fontSize:12, fontWeight:700, color:'#7d8590', textTransform:'uppercase', letterSpacing:.5 }}>SQL Level</span>
            <span style={{ padding:'3px 10px', borderRadius:20, fontSize:12, fontWeight:700,
                            background: currentLevel.bg, color: currentLevel.color }}>
              {currentLevel.label}
            </span>
          </div>
          <span style={{ color:'#7d8590', fontSize:12 }}>{sqlScore} XP</span>
        </div>
        <div style={{ height:5, background:'#21262d', borderRadius:99, overflow:'hidden', marginBottom:6 }}>
          <div style={{ width:`${progressToNext}%`, height:'100%', background: currentLevel.color,
                         borderRadius:99, transition:'width .6s' }} />
        </div>
        {nextLevel ? (
          <div style={{ color:'#7d8590', fontSize:12 }}>
            {nextLevel.min - sqlScore} XP to{' '}
            <span style={{ color: nextLevel.color, fontWeight:600 }}>{nextLevel.label}</span>
            {' '}· earn XP by completing exercises (easy=1, medium=2, hard=3)
          </div>
        ) : (
          <div style={{ color: currentLevel.color, fontSize:12, fontWeight:600 }}>
            Maximum level reached! You are a SQL Expert.
          </div>
        )}
      </div>

      {/* Continue learning */}
      {nextEx && (
        <div style={{ marginBottom:28 }}>
          <h2 style={{ margin:'0 0 12px', fontSize:13, fontWeight:600, color:'#8b949e',
                       textTransform:'uppercase', letterSpacing:.5 }}>Continue Learning</h2>
          <button onClick={() => onNavigate('exercise', { exerciseId: nextEx.id })} style={{
            ...card, display:'flex', alignItems:'center', justifyContent:'space-between',
            padding:'18px 22px', width:'100%', textAlign:'left', cursor:'pointer',
            border:'1px solid #30363d', transition:'border-color .15s, background .15s',
          }}
          onMouseEnter={e => { e.currentTarget.style.borderColor='#388bfd'; e.currentTarget.style.background='#1c2431'; }}
          onMouseLeave={e => { e.currentTarget.style.borderColor='#30363d'; e.currentTarget.style.background='#161b22'; }}
          >
            <div style={{ display:'flex', alignItems:'center', gap:16 }}>
              <div style={{ width:40, height:40, borderRadius:10, background:'#388bfd18',
                             display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0 }}>
                <Icon.Book s={18} />
              </div>
              <div>
                <div style={{ color:'#e6edf3', fontWeight:600, fontSize:15, marginBottom:2 }}>{nextEx.title}</div>
                <div style={{ display:'flex', gap:8, alignItems:'center' }}>
                  <DiffBadge level={nextEx.difficulty} />
                  <span style={{ color:'#7d8590', fontSize:12 }}>{nextEx.topic}</span>
                </div>
              </div>
            </div>
            <div style={{ color:'#388bfd', display:'flex', alignItems:'center', gap:4, fontWeight:600, fontSize:14, flexShrink:0 }}>
              Continue <Icon.ChevronRight s={14} />
            </div>
          </button>
        </div>
      )}

      {/* Tracks */}
      <div style={{ marginBottom:32 }}>
        <h2 style={{ margin:'0 0 12px', fontSize:13, fontWeight:600, color:'#8b949e',
                     textTransform:'uppercase', letterSpacing:.5 }}>Learning Tracks</h2>
        <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr', gap:14 }}>
          {tracks.map(track => {
            const allLessons = track.modules.flatMap(m => m.lessons).filter(l => l.type === 'exercise' || l.type === 'injection');
            const done = allLessons.filter(l =>
              (l.type === 'exercise' && completed.exercises.has(l.exerciseId)) ||
              (l.type === 'injection' && completed.injections.has(l.injectionId))
            ).length;
            const pct = allLessons.length > 0 ? Math.round(done / allLessons.length * 100) : 0;
            const navTarget = track.id === 'sql' ? 'curriculum' : 'injection';

            return (
              <button key={track.id} onClick={() => onNavigate(navTarget)} style={{
                ...card, padding:'22px', textAlign:'left', cursor:'pointer',
                transition:'border-color .15s, background .15s',
              }}
              onMouseEnter={e => { e.currentTarget.style.borderColor=track.accent+'60'; e.currentTarget.style.background='#1c2431'; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor='#21262d'; e.currentTarget.style.background='#161b22'; }}
              >
                <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start', marginBottom:12 }}>
                  <div style={{ background: track.accent+'18', color: track.accent, fontSize:22, width:44, height:44,
                                 borderRadius:10, display:'flex', alignItems:'center', justifyContent:'center' }}>
                    {track.id === 'sql' ? '📊' : '⚡'}
                  </div>
                  <span style={{ color: pct === 100 ? '#3fb950' : '#7d8590', fontSize:12, fontWeight:600 }}>
                    {done}/{allLessons.length} done
                  </span>
                </div>
                <div style={{ color:'#e6edf3', fontWeight:700, fontSize:16, marginBottom:4 }}>{track.title}</div>
                <div style={{ color:'#8b949e', fontSize:12.5, marginBottom:16, lineHeight:1.5 }}>{track.subtitle}</div>
                <ProgBar pct={pct} accent={track.accent} />
                <div style={{ color: track.accent, fontSize:12, fontWeight:600, marginTop:8 }}>{pct}% complete</div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Challenge preview */}
      <div>
        <div style={{ display:'flex', justifyContent:'space-between', alignItems:'center', marginBottom:12 }}>
          <h2 style={{ margin:0, fontSize:13, fontWeight:600, color:'#8b949e',
                       textTransform:'uppercase', letterSpacing:.5 }}>Challenge Library</h2>
          <button onClick={() => onNavigate('challenges')} style={{
            background:'none', border:'none', color:'#388bfd', fontSize:13, fontWeight:600,
            cursor:'pointer', fontFamily:"'DM Sans',sans-serif", display:'flex', alignItems:'center', gap:4,
          }}>
            View all {CHALLENGES.length} <Icon.ChevronRight s={13} />
          </button>
        </div>
        <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:10 }}>
          {CHALLENGES.slice(0,3).map(ch => (
            <button key={ch.id} onClick={() => onNavigate('exercise', { exerciseId: ch.id, isChallenge: true })} style={{
              ...card, padding:'16px', textAlign:'left', cursor:'pointer',
              transition:'border-color .15s, background .15s', display:'flex', flexDirection:'column', gap:10,
            }}
            onMouseEnter={e => { e.currentTarget.style.borderColor='#30363d'; e.currentTarget.style.background='#1c2431'; }}
            onMouseLeave={e => { e.currentTarget.style.borderColor='#21262d'; e.currentTarget.style.background='#161b22'; }}
            >
              <div style={{ display:'flex', justifyContent:'space-between', alignItems:'flex-start' }}>
                <DiffBadge level={ch.difficulty} />
                {completed.challenges.has(ch.id) && (
                  <span style={{ color:'#3fb950', fontSize:11, fontWeight:600 }}>✓ Solved</span>
                )}
              </div>
              <div style={{ color:'#e6edf3', fontWeight:600, fontSize:13.5, lineHeight:1.4 }}>{ch.title}</div>
              <div style={{ color:'#7d8590', fontSize:11.5, fontFamily:"'DM Sans',sans-serif" }}>
                {ch.solvedBy.toLocaleString()} solvers
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Dashboard });
