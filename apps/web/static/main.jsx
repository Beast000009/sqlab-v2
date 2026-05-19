// SQLab entry point (Vite/ESM). Replaces the old in-browser-Babel + CDN setup.
// Order matters: react-globals must run before any component module so their
// top-level `const { useState } = React;` resolves.
import './react-globals.js';
import { createRoot } from 'react-dom/client';

// Data layer + globals (window.EXERCISES, sqlEngine, SQLAB_READY, sanitizeHtml…)
import './app-data.js';

// Legacy component/screen modules — each attaches itself to window.* as a
// side effect (Object.assign(window, …)). Imported for those side effects.
import './components/SQLEditor.jsx';
import './components/Sidebar.jsx';
import './screens/Onboarding.jsx';
import './screens/Dashboard.jsx';
import './screens/Curriculum.jsx';
import './screens/ExerciseLab.jsx';
import './screens/InjectionLab.jsx';
import './screens/Challenges.jsx';
import './screens/Sandbox.jsx';
import './screens/Profile.jsx';
import './screens/TheoryModal.jsx';

const { useState, useEffect } = React;

const STORAGE_KEY = 'sqlab_v1';
const EMPTY_COMPLETED = {
  exercises:  new Set(),
  challenges: new Set(),
  injections: new Set(),
};

function App() {
  const [screen,          setScreen]          = useState('onboarding');
  const [userName,        setUserName]        = useState('Alex');
  const [exerciseId,      setExerciseId]      = useState(null);
  const [isChallenge,     setIsChallenge]     = useState(false);
  const [injectionId,     setInjectionId]     = useState('inj-or');
  const [completed,       setCompleted]       = useState(EMPTY_COMPLETED);
  const [theoryLessonId,  setTheoryLessonId]  = useState(null);
  const [storageLoaded,   setStorageLoaded]   = useState(false);
  const [track,           setTrack]           = useState(null);

  // ── Hash routing: #/screen or #/exercise/:id etc. ─────────
  const buildHash = (scr, data = {}) => {
    if (scr === 'exercise' && data.exerciseId)
      return `#/${data.isChallenge ? 'challenge' : 'exercise'}/${encodeURIComponent(data.exerciseId)}`;
    if (scr === 'injection')
      return `#/injection/${encodeURIComponent(data.injectionId || injectionId)}`;
    if (scr === 'onboarding') return '#/';
    return `#/${scr}`;
  };
  const parseHash = () => {
    const h = (location.hash || '').replace(/^#\/?/, '');
    const [seg, rawId] = h.split('/');
    const id = rawId ? decodeURIComponent(rawId) : null;
    const KNOWN = ['dashboard','curriculum','challenges','sandbox','profile'];
    if (seg === 'exercise'  && id) return { screen:'exercise',  exerciseId:id, isChallenge:false };
    if (seg === 'challenge' && id) return { screen:'exercise',  exerciseId:id, isChallenge:true  };
    if (seg === 'injection')       return { screen:'injection', injectionId:id || injectionId };
    if (KNOWN.includes(seg))       return { screen:seg };
    return null;
  };
  const applyRoute = (r) => {
    if (!r) return;
    if (r.exerciseId  != null) setExerciseId(r.exerciseId);
    if (r.isChallenge != null) setIsChallenge(r.isChallenge);
    if (r.injectionId != null) setInjectionId(r.injectionId);
    setScreen(r.screen);
  };

  // ── Load from localStorage ────────────────────────────────
  useEffect(() => {
    let pastOnboarding = false;
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        setCompleted({
          exercises:  new Set(data.exercises  || []),
          challenges: new Set(data.challenges || []),
          injections: new Set(data.injections || []),
        });
        if (data.userName)       setUserName(data.userName);
        if (data.track)          setTrack(data.track);
        pastOnboarding = !!data.pastOnboarding;
      }
    } catch(e) {}
    // Deep link / refresh: an explicit route wins over the stored default.
    const routed = parseHash();
    if (routed)              applyRoute(routed);
    else if (pastOnboarding) setScreen('dashboard');
    setStorageLoaded(true);
  }, []);

  // ── React to browser back/forward + manual hash edits ─────
  useEffect(() => {
    const onHash = () => { const r = parseHash(); if (r) applyRoute(r); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, [injectionId]);

  // ── Persist to localStorage ───────────────────────────────
  useEffect(() => {
    if (!storageLoaded) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({
        exercises:      [...completed.exercises],
        challenges:     [...completed.challenges],
        injections:     [...completed.injections],
        userName,
        track,
        pastOnboarding: screen !== 'onboarding',
      }));
    } catch(e) {}
  }, [completed, userName, screen, storageLoaded]);

  // ── Global keyboard shortcuts ─────────────────────────────
  useEffect(() => {
    const handler = (e) => {
      if (['TEXTAREA','INPUT'].includes(document.activeElement?.tagName)) return;
      if (e.key === 'Escape') {
        if (theoryLessonId) { setTheoryLessonId(null); return; }
        if (screen === 'exercise') navigate(isChallenge ? 'challenges' : 'curriculum');
        if (screen === 'injection') navigate('curriculum');
      }
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [screen, isChallenge, theoryLessonId]);

  const markComplete = (type, id) =>
    setCompleted(prev => ({ ...prev, [type]: new Set([...prev[type], id]) }));

  const navigate = (scr, data = {}) => {
    if (data.exerciseId)  { setExerciseId(data.exerciseId);  setIsChallenge(!!data.isChallenge); }
    if (data.injectionId) { setInjectionId(data.injectionId); }
    setScreen(scr);
    // Write the URL so refresh, deep-link, and browser back/forward work.
    const next = buildHash(scr, data);
    if (location.hash !== next) location.hash = next;
  };

  const fixedHeight = ['exercise','injection','sandbox'].includes(screen);
  const { Sidebar, Onboarding, Dashboard, Curriculum, ExerciseLab,
          InjectionLab, Challenges, Sandbox, Profile, TheoryModal } = window;

  return (
    <div style={{ display:'flex', height:'100vh', overflow:'hidden', background:'var(--bg)' }}>

      {screen !== 'onboarding' && <Sidebar screen={screen} userName={userName} onNavigate={s => navigate(s)} />}

      <main style={{ flex:1, minWidth:0, overflow: fixedHeight ? 'hidden' : 'auto',
                     height:'100vh', display:'flex', flexDirection:'column' }}>

        {screen === 'onboarding' && (
          <Onboarding onComplete={(name, chosenTrack) => {
            setUserName(name || 'Alex');
            if (chosenTrack) setTrack(chosenTrack);
            navigate(chosenTrack === 'sec' ? 'injection'
                   : chosenTrack === 'sql' ? 'curriculum'
                   : 'dashboard');
          }} />
        )}
        {screen === 'dashboard' && (
          <Dashboard userName={userName} onNavigate={navigate} completed={completed} />
        )}
        {screen === 'curriculum' && (
          <Curriculum
            onNavigate={navigate}
            completed={completed}
            onOpenTheory={id => setTheoryLessonId(id)}
          />
        )}
        {screen === 'exercise' && exerciseId && (
          <ExerciseLab
            key={exerciseId}
            exerciseId={exerciseId}
            isChallenge={isChallenge}
            onBack={() => navigate(isChallenge ? 'challenges' : 'curriculum')}
            onComplete={id => markComplete(isChallenge ? 'challenges' : 'exercises', id)}
            completed={completed}
          />
        )}
        {screen === 'injection' && (
          <InjectionLab
            key={injectionId}
            labId={injectionId}
            onNavigate={navigate}
            completed={completed}
            onComplete={id => markComplete('injections', id)}
          />
        )}
        {screen === 'challenges' && (
          <Challenges
            onOpen={(id, ch) => navigate('exercise', { exerciseId: id, isChallenge: ch })}
            completed={completed}
          />
        )}
        {screen === 'sandbox'  && <Sandbox />}
        {screen === 'profile'  && (
          <Profile userName={userName} onNavigate={navigate} completed={completed} />
        )}
      </main>

      {/* Theory modal overlay */}
      {theoryLessonId && (
        <TheoryModal
          lessonId={theoryLessonId}
          onClose={() => setTheoryLessonId(null)}
        />
      )}
    </div>
  );
}

class ErrorBoundary extends React.Component {
  constructor(p) { super(p); this.state = { error: null }; }
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.error('[SQLab] render error', error, info); }
  render() {
    if (this.state.error) {
      return (
        <div style={{ display:'grid', placeItems:'center', height:'100vh', padding:24,
                      color:'var(--text)', fontFamily:"'DM Sans',sans-serif", textAlign:'center' }}>
          <div style={{ maxWidth:460 }}>
            <div style={{ fontSize:30, marginBottom:12 }}>⚠️</div>
            <h1 style={{ fontSize:18, margin:'0 0 8px' }}>Something broke on this screen</h1>
            <p style={{ color:'#a3acb8', fontSize:13.5, lineHeight:1.6, margin:'0 0 18px' }}>
              The rest of the app is fine. Reload to recover — your progress is saved locally.
            </p>
            <button onClick={() => window.location.reload()} style={{
              padding:'9px 20px', background:'var(--accent)', color:'var(--accent-fg)', border:'none',
              borderRadius:8, fontWeight:600, fontSize:14, cursor:'pointer',
              fontFamily:"'DM Sans',sans-serif" }}>Reload</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

function StatusScreen({ children, spinner }) {
  return (
    <div style={{ display:'grid', placeItems:'center', height:'100vh', padding:24,
                  color:'#a3acb8', fontFamily:"'DM Sans',sans-serif", fontSize:14, textAlign:'center' }}>
      <div>
        {spinner && (
          <div style={{ width:32, height:32, border:'3px solid var(--border)', borderTopColor:'var(--accent)',
                        borderRadius:'50%', animation:'spin 0.8s linear infinite', margin:'0 auto 12px' }} />
        )}
        {children}
      </div>
    </div>
  );
}

function MountWhenReady() {
  const [phase, setPhase] = React.useState('loading'); // loading | ready | failed
  React.useEffect(() => {
    let alive = true;
    Promise.resolve(window.SQLAB_READY)
      .then(() => { if (alive) setPhase('ready'); })
      .catch((e) => { console.error('[SQLab] boot failed', e); if (alive) setPhase('failed'); });
    return () => { alive = false; };
  }, []);

  if (phase === 'loading') return <StatusScreen spinner>Loading SQLab…</StatusScreen>;
  if (phase === 'failed') {
    return (
      <StatusScreen>
        <div style={{ fontSize:28, marginBottom:10 }}>🔌</div>
        <div style={{ color:'var(--text)', fontSize:16, fontWeight:600, marginBottom:6 }}>Can’t reach the API</div>
        <div style={{ maxWidth:380, lineHeight:1.6, marginBottom:16 }}>
          The curriculum failed to load. Is the API running on port 4000?
        </div>
        <button onClick={() => window.location.reload()} style={{
          padding:'8px 18px', background:'var(--accent)', color:'var(--accent-fg)', border:'none',
          borderRadius:8, fontWeight:600, fontSize:13.5, cursor:'pointer',
          fontFamily:"'DM Sans',sans-serif" }}>Retry</button>
      </StatusScreen>
    );
  }
  return <ErrorBoundary><App /></ErrorBoundary>;
}

createRoot(document.getElementById('root')).render(<MountWhenReady />);
