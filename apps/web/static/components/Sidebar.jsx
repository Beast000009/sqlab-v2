// components/Sidebar.jsx

function Sidebar({ screen, onNavigate, userName }) {
  const { Icon } = window;
  const initial = (userName || 'A').trim().charAt(0).toUpperCase() || 'A';

  const items = [
    { id:'dashboard',  label:'Home',        Ic: Icon.Home },
    { id:'curriculum', label:'Learn SQL',    Ic: Icon.Book },
    { id:'injection',  label:'SQLi Lab',     Ic: Icon.Shield },
    { id:'challenges', label:'Challenges',   Ic: Icon.Terminal },
    { id:'sandbox',    label:'Sandbox',      Ic: Icon.Grid },
  ];

  const navBtnStyle = (active) => ({
    display:'flex', flexDirection:'column', alignItems:'center', justifyContent:'center',
    gap:5, padding:'10px 0', borderRadius:8, border:'none', cursor:'pointer', width:'100%',
    background: active ? 'rgba(56,139,253,0.12)' : 'transparent',
    color: active ? '#58a6ff' : '#8b949e',
    transition:'background .15s, color .15s',
  });

  return (
    <aside style={{
      width:68, minWidth:68, height:'100vh',
      background:'#0d1117', borderRight:'1px solid #21262d',
      display:'flex', flexDirection:'column', alignItems:'center',
      padding:'14px 6px 18px', gap:2, flexShrink:0,
    }}>
      {/* Logo mark */}
      <div style={{
        width:36, height:36, borderRadius:9, background:'linear-gradient(135deg,#388bfd,#1f6feb)',
        display:'flex', alignItems:'center', justifyContent:'center',
        color:'#fff', fontWeight:800, fontFamily:"'DM Sans',sans-serif",
        fontSize:12, letterSpacing:-.5, marginBottom:16, flexShrink:0,
      }}>SQ</div>

      {/* Nav items */}
      <div style={{ flex:1, display:'flex', flexDirection:'column', gap:2, width:'100%' }}>
        {items.map(({ id, label, Ic }) => {
          const active = screen === id;
          return (
            <button key={id} title={label} onClick={() => onNavigate(id)} style={navBtnStyle(active)}>
              <Ic s={18} />
              <span style={{ fontSize:9, fontFamily:"'DM Sans',sans-serif", fontWeight:600,
                             letterSpacing:.4, textTransform:'uppercase' }}>
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Profile */}
      <button
        title="Profile"
        onClick={() => onNavigate('profile')}
        style={{
          width:34, height:34, borderRadius:'50%',
          background: screen === 'profile' ? '#388bfd' : '#21262d',
          border: screen === 'profile' ? '2px solid #388bfd' : '2px solid #30363d',
          cursor:'pointer', color:'#fff',
          fontFamily:"'DM Sans',sans-serif", fontWeight:700, fontSize:13,
          display:'flex', alignItems:'center', justifyContent:'center',
          transition:'all .15s', flexShrink:0,
        }}
      >{initial}</button>
    </aside>
  );
}

Object.assign(window, { Sidebar });
