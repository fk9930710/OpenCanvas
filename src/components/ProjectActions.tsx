import { useRef, useState } from 'react';
import { currentFrame } from '../canvas-core/project';
import { CANVAS_SIZES } from '../canvas-core/constants';
import { serializeSDK, type PersistedState } from '../stores/persistence';
import { useCanvasStore } from '../stores/canvas-store';
import type { CanvasSize, RGBA } from '../canvas-core/types';
import { encodeProjectGif } from '../canvas-core/gif-export';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function composePixel(layers: ReturnType<typeof currentFrame>['layers'], x: number, y: number): RGBA {
  let color: RGBA = [0, 0, 0, 0];
  for (const layer of layers) {
    if (!layer.visible) continue;
    const pixel = layer.pixels[y]?.[x];
    if (pixel && pixel[3] > 0) {
      color = pixel;
    }
  }
  return color;
}

function exportCurrentFramePng(state: PersistedState): void {
  const project = state.project;
  const frame = project.frames[project.currentFrameIndex];
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx || !frame) return;

  const exportScale = Math.max(1, Math.ceil(1080 / project.size));
  const exportSize = project.size * exportScale;
  canvas.width = exportSize;
  canvas.height = exportSize;
  ctx.imageSmoothingEnabled = false;

  for (let y = 0; y < project.size; y++) {
    for (let x = 0; x < project.size; x++) {
      const layers = project.backgroundLayer ? [project.backgroundLayer, ...frame.layers] : frame.layers;
      const [r, g, b, a] = composePixel(layers, x, y);
      if (a === 0) continue;
      ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${a / 255})`;
      ctx.fillRect(x * exportScale, y * exportScale, exportScale, exportScale);
    }
  }

  canvas.toBlob(blob => {
    if (blob) {
      downloadBlob(blob, `${project.name || 'opencanvas'}-frame-${project.currentFrameIndex + 1}.png`);
    }
  }, 'image/png');
}

function exportProjectGif(state: PersistedState, fps: number): void {
  const blob = encodeProjectGif(state.project, fps);
  downloadBlob(blob, `${state.project.name || 'opencanvas'}-animation.gif`);
}

const buttonStyle = {
  color: '#d7d7d9',
  background: 'rgba(255,255,255,0.04)',
  border: '1px solid rgba(255,255,255,0.1)',
  borderRadius: 6,
  cursor: 'pointer',
  fontSize: 12,
  padding: '7px 10px',
};

export function ProjectActions() {
  const [open, setOpen] = useState(false);
  const [newSize, setNewSize] = useState<CanvasSize>(32);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const sdk = useCanvasStore(s => s.sdk);
  const newProject = useCanvasStore(s => s.newProject);
  const renameProject = useCanvasStore(s => s.renameProject);
  const importProject = useCanvasStore(s => s.importProject);
  const executeCommands = useCanvasStore(s => s.executeCommands);
  const fps = useCanvasStore(s => s.fps);

  const handleSaveProject = () => {
    const data = serializeSDK(sdk);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    downloadBlob(blob, `${sdk.project.name || 'opencanvas'}.opencanvas.json`);
  };

  const handleLoadProject = async (file: File) => {
    const text = await file.text();
    const data = JSON.parse(text) as PersistedState;
    importProject(data);
  };

  const handleLoadProjects = async (files: FileList | null) => {
    const projectFiles = Array.from(files ?? []);
    for (const file of projectFiles) {
      await handleLoadProject(file);
    }
  };

  return (
    <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 8, padding: '0 14px', borderLeft: '1px solid rgba(255,255,255,0.07)' }}>
      <button onClick={() => setOpen(v => !v)} style={buttonStyle}>File</button>
      <button onClick={handleSaveProject} style={buttonStyle}>Save</button>
      <button onClick={() => fileInputRef.current?.click()} style={buttonStyle}>Open</button>
      <button onClick={() => exportCurrentFramePng(serializeSDK(sdk))} style={buttonStyle}>Export PNG</button>
      <button onClick={() => exportProjectGif(serializeSDK(sdk), fps)} style={buttonStyle}>Export GIF</button>
      {open && (
        <div style={{
          position: 'absolute',
          top: 46,
          right: 14,
          zIndex: 10,
          width: 220,
          padding: 8,
          background: '#19191a',
          border: '1px solid rgba(255,255,255,0.14)',
          borderRadius: 8,
          boxShadow: '0 18px 40px rgba(0,0,0,0.45)',
          display: 'flex',
          flexDirection: 'column',
          gap: 6,
        }}>
          <div style={{ display: 'flex', gap: 6 }}>
            <select
              value={newSize}
              onChange={e => setNewSize(Number(e.target.value) as CanvasSize)}
              style={{ flex: 1, background: '#252525', border: '1px solid #444', borderRadius: 3, color: '#ccc', fontSize: 11, padding: '4px 6px' }}
            >
              {CANVAS_SIZES.map(size => (
                <option key={size} value={size}>{size}x{size}</option>
              ))}
            </select>
            <button onClick={() => { newProject(newSize); setOpen(false); }} style={buttonStyle}>New</button>
          </div>
          <button
            onClick={() => {
              const name = window.prompt('Project name', sdk.project.name);
              if (name) renameProject(name);
              setOpen(false);
            }}
            style={buttonStyle}
          >
            Rename Project
          </button>
          <button
            onClick={() => {
              executeCommands([{ type: 'frame.create' }], 'Create new frame');
              setOpen(false);
            }}
            style={buttonStyle}
          >
            New Frame
          </button>
          <button onClick={() => { handleSaveProject(); setOpen(false); }} style={buttonStyle}>Save Project</button>
          <button onClick={() => { fileInputRef.current?.click(); setOpen(false); }} style={buttonStyle}>Open Project</button>
          <button onClick={() => { exportCurrentFramePng(serializeSDK(sdk)); setOpen(false); }} style={buttonStyle}>Export PNG</button>
          <button onClick={() => { exportProjectGif(serializeSDK(sdk), fps); setOpen(false); }} style={buttonStyle}>Export GIF</button>
        </div>
      )}
      <input
        ref={fileInputRef}
        type="file"
        accept=".opencanvas,.json,.opencanvas.json,application/json"
        multiple
        onChange={e => {
          void handleLoadProjects(e.target.files);
          e.currentTarget.value = '';
        }}
        style={{ display: 'none' }}
      />
    </div>
  );
}
