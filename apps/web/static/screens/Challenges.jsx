// screens/Challenges.jsx — LeetCode-style challenge library

const { useState } = React;

function Challenges({ onOpen, completed }) {
  const { CHALLENGES } = window;
  const { DiffBadge, TopicTag, Icon } = window;

  const [diffFilter, setDiffFilter] = useState('all');
  const [topicFilter, setTopicFilter] = useState('all');
  const [search, setSearch] = useState('');

  const topics = ['all', ...Array.from(new Set(CHALLENGES.map(c => c.topic)))];
  const diffs  = ['all', 'easy', 'medium', 'hard'];

  const filtered = CHALLENGES.filter(c => {
    if (diffFilter !== 'all' && c.difficulty !== diffFilter) return false;
    if (topicFilter !== 'all' && c.topic !== topicFilter) return false;
    if (search && !c.title.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const stats = {
    easy:   CHALLENGES.filter(c => c.difficulty === 'easy'   && completed.challenges.has(c.id)).length + '/' + CHALLENGES.filter(c => c.difficulty === 'easy').length,
    medium: CHALLENGES.filter(c => c.difficulty === 'medium' && completed.challenges.has(c.id)).length + '/' + CHALLENGES.filter(c => c.difficulty === 'medium').length,
    hard:   CHALLENGES.filter(c => c.difficulty === 'hard'   && completed.challenges.has(c.id)).length + '/' + CHALLENGES.filter(c => c.difficulty === 'hard').length,
  };

  const diffColors = { easy:'#3fb950', medium:'#d29922', hard:'#f85149' };

  return (
    <div style={{ height:'100%', overflow:'auto', fontFamily:"'DM Sans',sans-serif" }}>
      <div style={{ padding:'32px 36px', maxWidth:960, margin:'0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom:28 }}>
          <h1 style={{ margin:'0 0 6px', color:'#e6edf3', fontSize:24, fontWeight:700 }}>Challenge Library</h1>
          <p style={{ margin:'0 0 20px', color:'#8b949e', fontSize:14 }}>
            Solve {CHALLENGES.length} SQL challenges across multiple topics and difficulty levels.
          </p>

          {/* Stat pills */}
          <div style={{ display:'flex', gap:10 }}>
            {Object.entries(stats).map(([d, s]) => (
              <div key={d} style={{ padding:'8px 16px', background:'#161b22', border:'1px solid #21262d',
                                     borderRadius:8, display:'flex', alignItems:'center', gap:8 }}>
                <div style={{ width:8, height:8, borderRadius:'50%', background: diffColors[d] }} />
                <span style={{ color:'#8b949e', fontSize:12.5, textTransform:'capitalize' }}>{d}</span>
                <span style={{ color: diffColors[d], fontSize:13, fontWeight:700 }}>{s}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Filters */}
        <div style={{ display:'flex', gap:10, marginBottom:22, flexWrap:'wrap', alignItems:'center' }}>
          {/* Search */}
          <div style={{ position:'relative', flex:1, minWidth:200 }}>
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search challenges…"
              style={{ width:'100%', padding:'9px 12px 9px 36px', background:'#161b22',
                       border:'1px solid #30363d', borderRadius:8, color:'#e6edf3',
                       fontFamily:"'DM Sans',sans-serif", fontSize:13.5, outline:'none',
                       boxSizing:'border-box' }}
            />
            <div style={{ position:'absolute', left:11, top:'50%', transform:'translateY(-50%)', color:'#7d8590' }}>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>
            </div>
          </div>

          {/* Difficulty filter */}
          <div style={{ display:'flex', gap:4 }}>
            {diffs.map(d => (
              <button key={d} onClick={() => setDiffFilter(d)} style={{
                padding:'7px 14px', borderRadius:7, border:'1px solid',
                borderColor: diffFilter === d ? (diffColors[d] || '#388bfd') : '#30363d',
                background: diffFilter === d ? (diffColors[d] ? diffColors[d]+'18' : '#388bfd18') : 'transparent',
                color: diffFilter === d ? (diffColors[d] || '#388bfd') : '#8b949e',
                fontSize:12.5, fontWeight:600, cursor:'pointer', fontFamily:"'DM Sans',sans-serif",
                textTransform:'capitalize',
              }}>{d}</button>
            ))}
          </div>
        </div>

        {/* Topic pills */}
        <div style={{ display:'flex', gap:6, marginBottom:24, flexWrap:'wrap' }}>
          {topics.map(t => (
            <button key={t} onClick={() => setTopicFilter(t)} style={{
              padding:'5px 12px', borderRadius:99, border:'1px solid',
              borderColor: topicFilter === t ? '#388bfd' : '#30363d',
              background: topicFilter === t ? '#388bfd18' : 'transparent',
              color: topicFilter === t ? '#388bfd' : '#7d8590',
              fontSize:12, cursor:'pointer', fontFamily:"'DM Sans',sans-serif", fontWeight:500,
              textTransform: t === 'all' ? 'capitalize' : 'none',
            }}>{t === 'all' ? 'All Topics' : t}</button>
          ))}
        </div>

        {/* Challenge count */}
        <div style={{ color:'#7d8590', fontSize:12.5, marginBottom:14 }}>
          {filtered.length} challenge{filtered.length !== 1 ? 's' : ''}
          {(diffFilter !== 'all' || topicFilter !== 'all' || search) ? ' matching filters' : ''}
        </div>

        {/* Challenge list */}
        <div style={{ display:'flex', flexDirection:'column', gap:8 }}>
          {filtered.length === 0 ? (
            <div style={{ padding:'48px 24px', textAlign:'center', color:'#7d8590', fontSize:14 }}>
              No challenges match the current filters.
            </div>
          ) : filtered.map((ch, i) => {
            const done = completed.challenges.has(ch.id);
            return (
              <button key={ch.id}
                onClick={() => onOpen(ch.id, true)}
                style={{
                  display:'flex', alignItems:'center', gap:16, padding:'16px 18px',
                  background:'#161b22', border:'1px solid #21262d', borderRadius:10,
                  cursor:'pointer', textAlign:'left', transition:'border-color .15s, background .15s', width:'100%',
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor='#30363d'; e.currentTarget.style.background='#1c2431'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor='#21262d'; e.currentTarget.style.background='#161b22'; }}
              >
                {/* Number */}
                <div style={{ width:34, height:34, borderRadius:8, background: done ? '#3fb95018' : '#21262d',
                               border:`1px solid ${done ? '#3fb95040' : '#30363d'}`,
                               color: done ? '#3fb950' : '#7d8590', fontWeight:700, fontSize:13,
                               display:'flex', alignItems:'center', justifyContent:'center', flexShrink:0,
                               fontFamily:"'DM Sans',sans-serif" }}>
                  {done ? <Icon.Check s={14} /> : i + 1}
                </div>

                {/* Title + desc */}
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ color: done ? '#8b949e' : '#e6edf3', fontWeight:600, fontSize:14.5, marginBottom:4 }}>
                    {ch.title}
                  </div>
                  <div style={{ color:'#7d8590', fontSize:12.5, lineHeight:1.4, overflow:'hidden',
                                 textOverflow:'ellipsis', whiteSpace:'nowrap' }}>
                    {ch.description}
                  </div>
                </div>

                {/* Tags + stats */}
                <div style={{ display:'flex', alignItems:'center', gap:10, flexShrink:0 }}>
                  <TopicTag>{ch.topic}</TopicTag>
                  <DiffBadge level={ch.difficulty} />
                  <span style={{ color:'#7d8590', fontSize:12, minWidth:70, textAlign:'right' }}>
                    {ch.solvedBy.toLocaleString()} solved
                  </span>
                  <Icon.ChevronRight s={14} />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { Challenges });
