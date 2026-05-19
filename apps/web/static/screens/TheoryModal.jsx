// screens/TheoryModal.jsx — Full-screen theory lesson viewer

function TheoryModal({ lessonId, onClose }) {
  const content = window.THEORY_CONTENT && window.THEORY_CONTENT[lessonId];

  if (!content) {
    return (
      <div style={{ position:'fixed', inset:0, zIndex:200, background:'#080c12', overflow:'auto',
                     display:'flex', alignItems:'center', justifyContent:'center', fontFamily:"'DM Sans',sans-serif" }}>
        <div style={{ textAlign:'center' }}>
          <div style={{ color:'#7d8590', fontSize:14, marginBottom:16 }}>Theory content coming soon.</div>
          <button onClick={onClose} style={{ padding:'9px 22px', background:'#388bfd', border:'none',
            borderRadius:8, color:'#fff', fontSize:14, cursor:'pointer', fontFamily:"'DM Sans',sans-serif" }}>
            ← Back
          </button>
        </div>
      </div>
    );
  }

  const hlCode = (c) => ({ __html: window.highlightSQL(c) });

  const renderSection = (s, i) => {
    switch (s.type) {
      case 'intro':
        return <p key={i} style={{ fontSize:16, color:'#c9d1d9', lineHeight:1.8, marginBottom:24,
                                    borderLeft:'3px solid #388bfd', paddingLeft:16, fontStyle:'italic' }}>{s.text}</p>;
      case 'heading':
        return <h3 key={i} style={{ margin:'28px 0 12px', color:'#e6edf3', fontSize:18, fontWeight:700 }}>{s.text}</h3>;
      case 'text':
        return <p key={i} style={{ margin:'0 0 16px', color:'#8b949e', fontSize:14.5, lineHeight:1.75 }}
                  dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(s.text) }} />;
      case 'code':
        return (
          <div key={i} style={{ marginBottom:20 }}>
            {s.label && <div style={{ color:'#7d8590', fontSize:11, fontWeight:700, letterSpacing:.5,
                                       textTransform:'uppercase', marginBottom:6, fontFamily:"'DM Sans',sans-serif" }}>
              {s.label}
            </div>}
            <pre style={{ margin:0, padding:'16px 20px', background:'#080c12', border:'1px solid #21262d',
                           borderRadius:10, fontFamily:"'JetBrains Mono',monospace", fontSize:13,
                           lineHeight:1.75, overflowX:'auto', whiteSpace:'pre-wrap' }}
                 dangerouslySetInnerHTML={hlCode(s.content)} />
          </div>
        );
      case 'list':
        return (
          <ul key={i} style={{ margin:'0 0 20px', paddingLeft:20, color:'#8b949e', fontSize:14.5, lineHeight:1.85 }}>
            {s.items.map((item, j) => (
              <li key={j} style={{ marginBottom:4 }} dangerouslySetInnerHTML={{ __html: window.sanitizeHtml(item) }} />
            ))}
          </ul>
        );
      case 'tip':
        return (
          <div key={i} style={{ margin:'20px 0', padding:'14px 18px', background:'#388bfd12',
                                  border:'1px solid #388bfd30', borderRadius:10,
                                  color:'#8b949e', fontSize:13.5, lineHeight:1.7 }}>
            <span style={{ color:'#388bfd', fontWeight:700, marginRight:6 }}>💡 Tip:</span>
            {s.text}
          </div>
        );
      case 'func-table':
        return (
          <div key={i} style={{ marginBottom:22, overflowX:'auto' }}>
            <table style={{ width:'100%', borderCollapse:'collapse', fontFamily:"'JetBrains Mono',monospace", fontSize:13 }}>
              <thead>
                <tr>
                  {['Function','Description','Example'].map(h => (
                    <th key={h} style={{ padding:'8px 14px', background:'#1c2431', color:'#8b949e',
                                          textAlign:'left', borderBottom:'1px solid #2d333b',
                                          fontFamily:"'DM Sans',sans-serif", fontSize:11,
                                          textTransform:'uppercase', letterSpacing:.4 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {s.rows.map((row, j) => (
                  <tr key={j}>
                    <td style={{ padding:'9px 14px', borderBottom:'1px solid #21262d', color:'#a5d6ff', fontWeight:600 }}>{row.func}</td>
                    <td style={{ padding:'9px 14px', borderBottom:'1px solid #21262d', color:'#8b949e', fontFamily:"'DM Sans',sans-serif" }}>{row.desc}</td>
                    <td style={{ padding:'9px 14px', borderBottom:'1px solid #21262d', color:'#7d8590', fontSize:12 }}>{row.example}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      default:
        return null;
    }
  };

  return (
    <div style={{ position:'fixed', inset:0, zIndex:200, background:'#080c12',
                   overflow:'auto', fontFamily:"'DM Sans',sans-serif" }}>
      {/* Sticky header */}
      <div style={{ position:'sticky', top:0, background:'#0d1117', borderBottom:'1px solid #21262d',
                     padding:'0 32px', display:'flex', alignItems:'center', gap:12,
                     height:52, zIndex:10 }}>
        <button onClick={onClose} style={{ background:'none', border:'none', color:'#8b949e',
                                            cursor:'pointer', fontSize:13, display:'flex',
                                            alignItems:'center', gap:5, fontFamily:"'DM Sans',sans-serif" }}>
          ← Curriculum
        </button>
        <div style={{ width:1, height:20, background:'#21262d' }} />
        <span style={{ color:'#7d8590', fontSize:12.5 }}>{content.track}</span>
        <div style={{ flex:1 }} />
        <span style={{ color:'#7d8590', fontSize:12, background:'#21262d', padding:'3px 10px', borderRadius:4 }}>
          {content.readTime}
        </span>
      </div>

      {/* Content */}
      <div style={{ maxWidth:720, margin:'0 auto', padding:'44px 32px 80px' }}>
        <div style={{ color:'#388bfd', fontSize:12, fontWeight:700, textTransform:'uppercase',
                       letterSpacing:.5, marginBottom:10 }}>{content.track}</div>
        <h1 style={{ margin:'0 0 32px', color:'#e6edf3', fontSize:30, fontWeight:700, lineHeight:1.2 }}>
          {content.title}
        </h1>

        {content.sections.map(renderSection)}

        {/* Footer nav */}
        <div style={{ marginTop:48, paddingTop:24, borderTop:'1px solid #21262d',
                       display:'flex', justifyContent:'space-between', alignItems:'center' }}>
          <button onClick={onClose} style={{ padding:'10px 22px', background:'#21262d',
                                              border:'none', borderRadius:8, color:'#e6edf3',
                                              fontSize:14, cursor:'pointer', fontWeight:500 }}>
            ← Back to Curriculum
          </button>
          <span style={{ color:'#7d8590', fontSize:12 }}>Press Esc to close</span>
        </div>
      </div>

      <style>{`
        code { background:#21262d; padding:1px 5px; border-radius:4px;
               font-family:'JetBrains Mono',monospace; font-size:12.5px; color:#a5d6ff; }
        strong { color:#e6edf3; }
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

Object.assign(window, { TheoryModal });
