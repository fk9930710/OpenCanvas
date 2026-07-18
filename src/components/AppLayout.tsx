import { useEffect } from 'react';
import { Toolbar } from './Toolbar';
import { Canvas } from './Canvas';
import { LayerPanel } from './LayerPanel';
import { PalettePanel } from './PalettePanel';
import { HistoryPanel } from './HistoryPanel';
import { CommandInspector } from './CommandInspector';
import { FramePanel } from './FramePanel';
import { AIPanel } from './AIPanel';
import { ProjectActions } from './ProjectActions';
import { ProjectTabs } from './ProjectTabs';
import { useCanvasStore } from '../stores/canvas-store';
import { useCommandServer } from '../hooks/useCommandServer';

export function AppLayout() {
  const undo = useCanvasStore(s => s.undo);
  const redo = useCanvasStore(s => s.redo);
  const hydrateWorkspace = useCanvasStore(s => s.hydrateWorkspace);
  const workspaceReady = useCanvasStore(s => s.workspaceReady);
  const isPlaying = useCanvasStore(s => s.isPlaying);
  const fps = useCanvasStore(s => s.fps);
  const nextFrame = useCanvasStore(s => s.nextFrame);
  const zoom = useCanvasStore(s => s.zoom);
  const setZoom = useCanvasStore(s => s.setZoom);
  const zoomIn = useCanvasStore(s => s.zoomIn);
  const zoomOut = useCanvasStore(s => s.zoomOut);
  const resetZoom = useCanvasStore(s => s.resetZoom);

  useCommandServer();

  useEffect(() => {
    void hydrateWorkspace();
  }, [hydrateWorkspace]);

  useEffect(() => {
    if (!isPlaying) return;
    const timer = window.setInterval(nextFrame, 1000 / fps);
    return () => window.clearInterval(timer);
  }, [fps, isPlaying, nextFrame]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'z') {
        e.preventDefault();
        if (e.shiftKey) {
          redo();
        } else {
          undo();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [undo, redo]);

  return (
    <div className="oc-app">
      <header className="oc-topbar">
        <div className="oc-brand">
          <span className="oc-logo">OpenCanvas</span>
          <span className="oc-version">MVP v0.3</span>
        </div>
        <ProjectTabs />
        <ProjectActions />
      </header>

      {!workspaceReady && (
        <div className="oc-loading">Restoring workspace...</div>
      )}

      <div className="oc-main">
        <aside className="oc-sidebar">
          <Toolbar />
        </aside>

        <main className="oc-stage">
          <div
            className="oc-canvas-shell"
            onWheel={(e) => {
              e.preventDefault();
              const direction = e.deltaY < 0 ? 1 : -1;
              setZoom(zoom + direction);
            }}
          >
            <Canvas />
            <div className="oc-zoom-popover">
              <button onClick={zoomOut} className="oc-soft-button">-</button>
              <span>{zoom}x</span>
              <button onClick={zoomIn} className="oc-soft-button">+</button>
              <button onClick={resetZoom} className="oc-soft-button">Reset</button>
            </div>
          </div>
          <div style={{
            minWidth: 0,
            minHeight: 0,
            borderTop: '1px solid rgba(255,255,255,0.08)',
            background: 'linear-gradient(180deg, #151516, #101011)',
          }}>
            <FramePanel />
          </div>
        </main>

        <aside className="oc-right-panel">
          <LayerPanel />
          <PalettePanel />
          <CommandInspector />
          <HistoryPanel />
          <AIPanel />
        </aside>
      </div>
    </div>
  );
}
