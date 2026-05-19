// components/SQLEditor.jsx — shared SQL editor + table components

import CodeMirror from '@uiw/react-codemirror';
import { sql, PostgreSQL } from '@codemirror/lang-sql';
import { oneDark } from '@codemirror/theme-one-dark';
import { keymap, EditorView } from '@codemirror/view';
import { Prec } from '@codemirror/state';

const { useMemo } = React;

// ─── SQL EDITOR (CodeMirror 6) ──────────────────────────────
function SQLEditor({ value, onChange, height = 220, readOnly = false, onRun, ariaLabel = 'SQL query editor' }) {
  const cssHeight = typeof height === 'number' ? `${height}px` : height;

  // Ctrl/Cmd+Enter runs the query (highest precedence so it wins over defaults).
  const runKeymap = useMemo(() => Prec.highest(keymap.of([{
    key: 'Mod-Enter',
    preventDefault: true,
    run: () => { if (onRun) onRun(); return true; },
  }])), [onRun]);

  const extensions = useMemo(() => [
    sql({ dialect: PostgreSQL, upperCaseKeywords: true }),
    runKeymap,
    EditorView.lineWrapping,
    EditorView.contentAttributes.of({ 'aria-label': ariaLabel }),
    EditorView.theme({
      '&': { fontSize: '13.5px', background: 'var(--bg)' },
      '.cm-content': { fontFamily: "'JetBrains Mono', monospace" },
      '.cm-gutters': { background: 'var(--bg)', border: 'none', color: 'var(--text-mute)' },
      '&.cm-focused': { outline: 'none' },
    }),
  ], [runKeymap, ariaLabel]);

  return (
    <div style={{ height: cssHeight, overflow: 'hidden', borderRadius: 6, background: 'var(--bg)' }}>
      <CodeMirror
        value={value}
        height={cssHeight}
        readOnly={readOnly}
        theme={oneDark}
        extensions={extensions}
        basicSetup={{ lineNumbers: true, foldGutter: false, highlightActiveLine: !readOnly,
                      autocompletion: true, bracketMatching: true, closeBrackets: true }}
        onChange={(v) => onChange(v)}
      />
    </div>
  );
}

// ─── DATA TABLE (query results) ─────────────────────────────
function DataTable({ columns, rows, maxRows = 200 }) {
  if (!columns || columns.length === 0) {
    return <div style={{ padding:'24px', color:'#7d8590', fontSize:13, textAlign:'center', fontFamily:"'JetBrains Mono',monospace" }}>No columns returned</div>;
  }
  const displayed = rows.slice(0, maxRows);
  return (
    <div style={{ overflowX:'auto', fontSize:12.5, fontFamily:"'JetBrains Mono',monospace" }}>
      <table style={{ width:'100%', borderCollapse:'collapse', tableLayout:'auto' }}>
        <thead>
          <tr>
            {columns.map(col => (
              <th key={col} style={{ padding:'7px 14px', background:'#1c2431', color:'#8b949e',
                                     textAlign:'left', borderBottom:'1px solid #2d333b',
                                     whiteSpace:'nowrap', fontWeight:500, fontSize:11.5,
                                     letterSpacing:.3, textTransform:'uppercase' }}>
                {col}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {displayed.map((row, i) => (
            <tr key={i} style={{ background: i % 2 === 0 ? 'transparent' : '#0d111780' }}>
              {columns.map(col => {
                const val = row[col];
                return (
                  <td key={col} style={{ padding:'6px 14px', borderBottom:'1px solid #21262d',
                                         color: val === null ? '#7d8590' : '#e6edf3',
                                         fontStyle: val === null ? 'italic' : 'normal',
                                         whiteSpace:'nowrap', maxWidth:280,
                                         overflow:'hidden', textOverflow:'ellipsis' }}>
                    {val === null ? 'NULL'
                      : typeof val === 'object' ? JSON.stringify(val)
                      : typeof val === 'boolean' ? (val ? 'true' : 'false')
                      : String(val)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length > maxRows && (
        <div style={{ padding:'8px 14px', color:'#7d8590', fontSize:11.5 }}>
          … {rows.length - maxRows} more rows not shown
        </div>
      )}
    </div>
  );
}

// ─── DIFFICULTY BADGE ───────────────────────────────────────
function DiffBadge({ level }) {
  const map = { easy:['#3fb950','#3fb95018'], medium:['#d29922','#d2992218'], hard:['#f85149','#f8514918'] };
  const [c, bg] = map[level] || ['#8b949e','#8b949e18'];
  return (
    <span style={{ fontSize:10.5, fontWeight:700, color:c, background:bg,
                   padding:'2px 9px', borderRadius:99, textTransform:'uppercase',
                   letterSpacing:.6, fontFamily:"'DM Sans',sans-serif" }}>
      {level}
    </span>
  );
}

// ─── TOPIC TAG ──────────────────────────────────────────────
function TopicTag({ children }) {
  return (
    <span style={{ fontSize:11, color:'#8b949e', background:'#21262d',
                   padding:'2px 8px', borderRadius:4, fontFamily:"'DM Sans',sans-serif" }}>
      {children}
    </span>
  );
}

// ─── ICON COMPONENTS ────────────────────────────────────────
const Icon = {
  Home: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M3 9l9-7 9 7v11a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><polyline points="9,22 9,12 15,12 15,22"/></svg>,
  Book: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M4 19.5A2.5 2.5 0 016.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 014 19.5v-15A2.5 2.5 0 016.5 2z"/></svg>,
  Shield: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>,
  Terminal: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><polyline points="4,17 10,11 4,5"/><line x1="12" y1="19" x2="20" y2="19"/></svg>,
  Grid: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>,
  User: ({s=18}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>,
  Play: ({s=14}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor"><polygon points="5,3 19,12 5,21"/></svg>,
  Check: ({s=16}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round"><polyline points="20,6 9,17 4,12"/></svg>,
  ChevronRight: ({s=14}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="9,18 15,12 9,6"/></svg>,
  ChevronDown: ({s=14}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="6,9 12,15 18,9"/></svg>,
  Lightbulb: ({s=15}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><line x1="9" y1="18" x2="15" y2="18"/><line x1="10" y1="22" x2="14" y2="22"/><path d="M15.09 14c.18-.98.65-1.74 1.41-2.5A4.65 4.65 0 0018 8 6 6 0 006 8c0 1 .23 2.23 1.5 3.5A4.61 4.61 0 018.91 14"/></svg>,
  AlertCircle: ({s=15}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>,
  RefreshCw: ({s=14}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"><polyline points="23,4 23,10 17,10"/><polyline points="1,20 1,14 7,14"/><path d="M3.51 9a9 9 0 0114.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0020.49 15"/></svg>,
  Lock: ({s=16}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0110 0v4"/></svg>,
  Zap: ({s=16}) => <svg width={s} height={s} viewBox="0 0 24 24" fill="currentColor"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></svg>,
};

Object.assign(window, { SQLEditor, DataTable, DiffBadge, TopicTag, Icon });
