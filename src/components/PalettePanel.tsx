import { useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { hexToRgba, rgbaEquals, rgbaToHex } from '../canvas-core/palette';

export function PalettePanel() {
  const [panelOpen, setPanelOpen] = useState(true);
  const sdk = useCanvasStore(s => s.sdk);
  const setColor = useCanvasStore(s => s.setColor);
  const executeCommands = useCanvasStore(s => s.executeCommands);

  const colors = sdk.project.palette;
  const selectedHex = rgbaToHex(sdk.selectedColor);

  const handleCustomColor = (hex: string) => {
    if (!/^#[0-9a-fA-F]{6}$/.test(hex)) return;
    setColor(hexToRgba(hex));
  };

  const handleAddColor = () => {
    const color = hexToRgba(selectedHex);
    executeCommands([{ type: 'palette.add', color }], 'Add palette color');
    setColor(color);
  };

  return (
    <div className="oc-panel">
      <div className="oc-panel-title">
        <button onClick={() => setPanelOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
          <span>{panelOpen ? '▾' : '▸'}</span>
          <span>Palette</span>
        </button>
        {panelOpen && <button onClick={handleAddColor} className="oc-soft-button" style={{ width: 24, height: 24, borderRadius: 999, fontSize: 16, lineHeight: 1 }} title="Add color to palette">+</button>}
      </div>
      {!panelOpen ? null : (
      <>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(8, 1fr)', gap: 7 }}>
        {colors.map((c, i) => (
          <button
            key={i}
            onClick={() => setColor(c)}
            title={rgbaToHex(c)}
            style={{
              width: 30,
              height: 30,
              background: rgbaToHex(c),
              border: rgbaEquals(sdk.selectedColor, c) ? '2px solid #fff' : '1px solid rgba(255,255,255,0.1)',
              borderRadius: 3,
              cursor: 'pointer',
              padding: 0,
            }}
          />
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 8 }}>
        <input
          type="color"
          value={selectedHex}
          onChange={e => handleCustomColor(e.target.value)}
          title="Custom brush color"
          style={{ width: 34, height: 28, padding: 0, border: '1px solid rgba(255,255,255,0.12)', background: '#111', cursor: 'pointer', borderRadius: 4 }}
        />
        <input
          value={selectedHex}
          onChange={e => handleCustomColor(e.target.value)}
          style={{ minWidth: 0, flex: 1, padding: '6px 8px', background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 5, color: '#ccc', fontSize: 11, fontFamily: 'monospace' }}
        />
      </div>
      </>
      )}
    </div>
  );
}
