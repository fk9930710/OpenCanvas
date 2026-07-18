import { useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';

const constraintPresets = [
  { label: '8 colors max', value: '只能用 8 色以內' },
  { label: '1px outline', value: '所有物件輪廓必須有 1px 黑色外框' },
  { label: 'No AA', value: '禁止 anti-aliasing' },
  { label: 'Symmetry', value: '角色必須左右對稱' },
  { label: 'NES palette', value: '只用 NES 色盤' },
  { label: 'Game Boy', value: '只用 Game Boy 四色配色' },
];

export function AIPanel() {
  const [prompt, setPrompt] = useState('');
  const [constraints, setConstraints] = useState('');
  const [showConstraints, setShowConstraints] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const sendAIPrompt = useCanvasStore(s => s.sendAIPrompt);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;
    const fullPrompt = constraints.trim()
      ? `[Constraints: ${constraints.trim()}]\n${prompt.trim()}`
      : prompt.trim();
    setLoading(true);
    await sendAIPrompt(fullPrompt);
    setPrompt('');
    setLoading(false);
  };

  return (
    <div className="oc-panel" style={{ borderBottom: 'none' }}>
      <div className="oc-panel-title">
        <button onClick={() => setPanelOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
          <span>{panelOpen ? '▾' : '▸'}</span>
          <span>AI Assistant</span>
        </button>
      </div>

      {!panelOpen ? null : (
      <>
      <div style={{ display: 'flex', gap: 4, marginBottom: 4 }}>
        <button
          onClick={() => setShowConstraints(!showConstraints)}
          style={{
            background: showConstraints ? 'rgba(255,255,255,0.1)' : 'transparent',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 5,
            color: '#c8c8ca',
            cursor: 'pointer',
            fontSize: 10,
            padding: '2px 8px',
          }}
        >
          {showConstraints ? '▾ Constraints' : '▸ Constraints'}
        </button>
      </div>

      {showConstraints && (
        <div style={{ marginBottom: 6 }}>
          <textarea
            value={constraints}
            onChange={e => setConstraints(e.target.value)}
            placeholder="e.g. Only 8 colors, 1px black outline, anti-aliasing off..."
            rows={2}
            style={{
              width: '100%',
              padding: '4px 6px',
              background: 'rgba(255,255,255,0.05)',
              border: '1px solid rgba(255,255,255,0.12)',
              borderRadius: 4,
              color: '#ccc',
              fontSize: 10,
              outline: 'none',
              resize: 'vertical',
              fontFamily: 'inherit',
            }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3, marginTop: 4 }}>
            {constraintPresets.map(p => (
              <button
                key={p.label}
                onClick={() => setConstraints(c => c ? `${c}; ${p.value}` : p.value)}
                style={{
                  background: 'transparent',
                  border: '1px solid rgba(255,255,255,0.12)',
                  borderRadius: 5,
                  color: '#888',
                  cursor: 'pointer',
                  fontSize: 9,
                  padding: '2px 6px',
                }}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} style={{ display: 'flex', gap: 6 }}>
        <input
          value={prompt}
          onChange={e => setPrompt(e.target.value)}
          placeholder="Describe what you want to draw..."
          disabled={loading}
          style={{
            flex: 1,
            padding: '6px 8px',
            background: 'rgba(255,255,255,0.05)',
            border: '1px solid rgba(255,255,255,0.12)',
            borderRadius: 7,
            color: '#fff',
            fontSize: 11,
            outline: 'none',
          }}
        />
        <button
          type="submit"
          disabled={loading || !prompt.trim()}
          style={{
            padding: '6px 12px',
            background: loading ? '#333' : '#1677ff',
            border: 'none',
            borderRadius: 7,
            color: '#fff',
            cursor: loading ? 'not-allowed' : 'pointer',
            fontSize: 11,
          }}
        >
          {loading ? '...' : 'Send'}
        </button>
      </form>
      </>
      )}
    </div>
  );
}
