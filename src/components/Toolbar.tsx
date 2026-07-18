import { useState, type ReactNode } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import type { ToolType } from '../canvas-core/types';
import { canUndo } from '../canvas-core/history';
import { currentFrame } from '../canvas-core/project';

const tools: { type?: ToolType; icon: string; label: string; disabled?: boolean }[] = [
  { type: 'pencil', icon: '✎', label: 'Pencil' },
  { type: 'eraser', icon: '◇', label: 'Eraser' },
  { type: 'fill', icon: '◒', label: 'Fill' },
  { type: 'line', icon: '⌁', label: 'Line' },
  { type: 'rectangle', icon: '□', label: 'Rect' },
  { icon: '⌗', label: 'Select', disabled: true },
  { type: 'move', icon: '✦', label: 'Move' },
  { type: 'eyedropper', icon: '♢', label: 'Eyedropper' },
  { icon: 'T', label: 'Text', disabled: true },
  { icon: '▣', label: 'Bucket', disabled: true },
  { icon: '☝', label: 'Hand', disabled: true },
];

function SidebarSection({ title, defaultOpen = true, children }: { title: string; defaultOpen?: boolean; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <section style={{ borderBottom: '1px solid rgba(255,255,255,0.08)', padding: '6px 8px' }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%',
          display: 'flex',
          alignItems: 'center',
          gap: 6,
          padding: '5px 4px',
          background: 'transparent',
          border: 'none',
          color: '#a8a8ad',
          cursor: 'pointer',
          fontSize: 11,
          textAlign: 'left',
          textTransform: 'uppercase',
          letterSpacing: 0.5,
        }}
      >
        <span style={{ width: 10 }}>{open ? '▾' : '▸'}</span>
        <span>{title}</span>
      </button>
      {open && <div>{children}</div>}
    </section>
  );
}

function PropertiesPanel() {
  const sdk = useCanvasStore(s => s.sdk);
  const frame = currentFrame(sdk.project);
  const activeIndex = sdk.project.currentFrameIndex + 1;
  const rows = [
    ['Frame', `${activeIndex} / ${sdk.project.frames.length}`],
    ['Duration', '83 ms'],
    ['Size', `${sdk.project.size} x ${sdk.project.size}`],
    ['Layers', `${frame.layers.length}`],
  ];

  return (
    <div style={{ display: 'grid', gap: 7, padding: '2px 4px 8px' }}>
      {rows.map(([label, value]) => (
        <div key={label} style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 11, color: '#c9c9cc' }}>
          <span style={{ color: '#85858a' }}>{label}</span>
          <span>{value}</span>
        </div>
      ))}
    </div>
  );
}

export function Toolbar() {
  const activeTool = useCanvasStore(s => s.sdk.activeTool);
  const setTool = useCanvasStore(s => s.setTool);
  const undo = useCanvasStore(s => s.undo);
  const history = useCanvasStore(s => s.sdk.history);

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      minHeight: 0,
      overflowY: 'auto',
    }}>
      <SidebarSection title="Tools">
        <div style={{ display: 'grid', gap: 1 }}>
          {tools.map(t => (
            <button
              key={t.label}
              onClick={() => t.type && setTool(t.type)}
              disabled={t.disabled}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                width: '100%',
                padding: '6px 7px',
                background: activeTool === t.type ? 'rgba(255,255,255,0.13)' : 'transparent',
                color: t.disabled ? '#56565a' : '#f2f2f3',
                border: '1px solid transparent',
                borderRadius: 4,
                cursor: t.disabled ? 'default' : 'pointer',
                fontSize: 12,
                textAlign: 'left',
              }}
            >
              <span style={{ width: 16, color: activeTool === t.type ? '#31a8ff' : undefined }}>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </SidebarSection>
      <SidebarSection title="Actions" defaultOpen={false}>
        <button
          onClick={undo}
          disabled={!canUndo(history)}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            width: '100%',
            padding: '6px 7px',
            background: 'transparent',
            border: '1px solid transparent',
            borderRadius: 4,
            color: canUndo(history) ? '#f2f2f3' : '#56565a',
            cursor: canUndo(history) ? 'pointer' : 'default',
            fontSize: 12,
            textAlign: 'left',
          }}
        >
          <span style={{ width: 16 }}>↶</span>
          <span>Undo</span>
        </button>
      </SidebarSection>
      <SidebarSection title="Properties">
        <PropertiesPanel />
      </SidebarSection>
    </div>
  );
}
