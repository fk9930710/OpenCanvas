import { useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { rgbaToHex } from '../canvas-core/palette';
import type { Command } from '../canvas-core/types';

function formatCommand(cmd: Command): string {
  const parts: string[] = [cmd.type];

  if ('x' in cmd && cmd.x !== undefined && 'y' in cmd) {
    parts.push(`(${cmd.x}, ${cmd.y})`);
  }
  if ('from' in cmd && cmd.from) {
    parts.push(`(${cmd.from.x},${cmd.from.y})→(${'to' in cmd ? (cmd as any).to.x : ''},${'to' in cmd ? (cmd as any).to.y : ''})`);
  }
  if ('color' in cmd && cmd.color) {
    parts.push(rgbaToHex(cmd.color));
  }
  if ('layerId' in cmd && cmd.layerId) {
    parts.push(`layer:${cmd.layerId?.slice(0, 8)}`);
  }

  return parts.join(' ');
}

const commandLabels: Record<string, string> = {
  'draw.pixel': 'Draw Pixel',
  'draw.line': 'Draw Line',
  'draw.rect': 'Draw Rectangle',
  'draw.eraser': 'Erase',
  'fill.region': 'Flood Fill',
  'layer.create': 'Create Layer',
  'layer.delete': 'Delete Layer',
  'layer.rename': 'Rename Layer',
  'layer.toggle': 'Toggle Layer',
  'layer.move': 'Move Layer',
  'layer.duplicate': 'Duplicate Layer',
  'selection.set': 'Set Selection',
  'selection.clear': 'Clear Selection',
  'selection.move': 'Move Selection',
  'move.pixels': 'Move Pixels',
  'palette.set': 'Set Palette Color',
  'palette.add': 'Add Palette Color',
  'palette.remove': 'Remove Palette Color',
  'palette.replace': 'Replace Palette',
  'frame.create': 'Create Frame',
  'frame.duplicate': 'Duplicate Frame',
  'frame.delete': 'Delete Frame',
};

export function CommandInspector() {
  const sdk = useCanvasStore(s => s.sdk);
  const executeCommands = useCanvasStore(s => s.executeCommands);
  const skipCommand = useCanvasStore(s => s.skipCommand);
  const toggleCommandSkip = useCanvasStore(s => s.toggleCommandSkip);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(true);

  const entries = [...sdk.history.entries].reverse();

  const handleReplay = (commands: Command[]) => {
    executeCommands(commands, 'Replay');
  };

  return (
    <div className="oc-panel" style={{ flex: 1, minHeight: 190, overflowY: 'auto' }}>
      <div className="oc-panel-title">
        <button onClick={() => setPanelOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
          <span>{panelOpen ? '▾' : '▸'}</span>
          <span>Command Inspector</span>
        </button>
      </div>
      {!panelOpen ? null : (
      <>
      {entries.length === 0 && (
        <div style={{ color: '#666', fontSize: 12, fontStyle: 'italic' }}>
          No commands yet. Start drawing or ask AI to generate something.
        </div>
      )}
      {entries.map((e, entryIndex) => (
        <div
          key={`${e.id}-${entryIndex}`}
          style={{
            marginBottom: 6,
            border: '1px solid rgba(255,255,255,0.06)',
            borderRadius: 6,
            overflow: 'hidden',
            opacity: e.skipped ? 0.4 : 1,
            background: 'rgba(255,255,255,0.035)',
          }}
        >
          <div
            onClick={() => setExpandedId(expandedId === e.id ? null : e.id)}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              padding: '10px 10px',
              background: 'transparent',
              cursor: 'pointer',
              color: '#ddd',
              fontSize: 13,
            }}
          >
            <span style={{ color: e.skipped ? '#666' : '#4caf50', fontSize: 14 }}>
              {e.skipped ? '⏭' : '▷'}
            </span>
            <span style={{ flex: 1 }}>{e.description}</span>
            <span style={{ color: '#666', fontSize: 10 }}>
              {e.commands.length} cmd{e.commands.length !== 1 ? 's' : ''}
            </span>
            <button
              onClick={(ev) => { ev.stopPropagation(); handleReplay(e.commands); }}
              style={{
                background: 'none',
                border: '1px solid #555',
                borderRadius: 3,
                color: '#aaa',
                cursor: 'pointer',
                fontSize: 10,
                padding: '1px 6px',
              }}
              title="Replay"
            >
              ↻
            </button>
            <button
              onClick={(ev) => { ev.stopPropagation(); skipCommand(e.id); }}
              style={{
                background: 'none',
                border: '1px solid #555',
                borderRadius: 3,
                color: '#aaa',
                cursor: 'pointer',
                fontSize: 10,
                padding: '1px 6px',
              }}
              title={e.skipped ? 'Unskip' : 'Skip'}
            >
              {e.skipped ? '↩' : '⏭'}
            </button>
          </div>

          {expandedId === e.id && (
            <div style={{ padding: '4px 0', background: 'rgba(0,0,0,0.2)' }}>
              {e.commands.map((cmd, i) => {
                const skipped = 'skip' in cmd && cmd.skip;
                return (
                  <div
                    key={i}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '3px 8px 3px 16px',
                      color: skipped ? '#555' : '#aaa',
                      fontSize: 10,
                      fontFamily: 'monospace',
                      textDecoration: skipped ? 'line-through' : 'none',
                    }}
                  >
                    <button
                      onClick={() => toggleCommandSkip(e.id, i)}
                      style={{
                        background: 'none',
                        border: 'none',
                        cursor: 'pointer',
                        color: skipped ? '#444' : '#666',
                        fontSize: 9,
                        padding: 0,
                        minWidth: 14,
                      }}
                      title={skipped ? 'Unskip' : 'Skip'}
                    >
                      {skipped ? '↩' : '⏭'}
                    </button>
                    <span style={{ color: skipped ? '#444' : '#888', minWidth: 20 }}>
                      {i + 1}.
                    </span>
                    <span style={{
                      background: '#2a2a2a',
                      padding: '1px 4px',
                      borderRadius: 2,
                      color: '#4a6cf7',
                      minWidth: 80,
                    }}>
                      {commandLabels[cmd.type] ?? cmd.type}
                    </span>
                    <span style={{ flex: 1, color: skipped ? '#555' : '#888' }}>
                      {formatCommand(cmd)}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ))}
      </>
      )}
    </div>
  );
}
