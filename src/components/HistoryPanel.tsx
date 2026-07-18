import { useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { canUndo, canRedo } from '../canvas-core/history';

export function HistoryPanel() {
  const [panelOpen, setPanelOpen] = useState(false);
  const sdk = useCanvasStore(s => s.sdk);
  const undo = useCanvasStore(s => s.undo);
  const redo = useCanvasStore(s => s.redo);

  const { history } = sdk;

  return (
    <div className="oc-panel" style={{ maxHeight: 190, overflowY: 'auto' }}>
      <div className="oc-panel-title" style={{ marginBottom: 8 }}>
        <button onClick={() => setPanelOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
          <span>{panelOpen ? '▾' : '▸'}</span>
          <span>History</span>
        </button>
      </div>
      {!panelOpen ? null : (
      <>
      <div style={{ display: 'flex', gap: 4, marginBottom: 6 }}>
        <button
          onClick={undo}
          disabled={!canUndo(history)}
          className="oc-soft-button"
          style={{ padding: '5px 9px', fontSize: 12, cursor: canUndo(history) ? 'pointer' : 'default', opacity: canUndo(history) ? 1 : 0.45 }}
        >
          Undo
        </button>
        <button
          onClick={redo}
          disabled={!canRedo(history)}
          className="oc-soft-button"
          style={{ padding: '5px 9px', fontSize: 12, cursor: canRedo(history) ? 'pointer' : 'default', opacity: canRedo(history) ? 1 : 0.45 }}
        >
          Redo
        </button>
      </div>
      <div style={{ maxHeight: 120, overflowY: 'auto' }}>
        {history.entries.map((e, i) => (
          <div
            key={`${e.id}-${i}`}
            style={{
              padding: '2px 4px',
              fontSize: 10,
              color: i === history.cursor ? '#fff' : '#888',
              background: i === history.cursor ? 'rgba(255,255,255,0.08)' : 'transparent',
              borderRadius: 4,
              textDecoration: e.skipped ? 'line-through' : 'none',
            }}
          >
            {e.description}
          </div>
        ))}
      </div>
      </>
      )}
    </div>
  );
}
