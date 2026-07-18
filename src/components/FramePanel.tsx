import { useEffect, useRef } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { rgbaToHex } from '../canvas-core/palette';
import { ensureBackgroundLayer } from '../canvas-core/project';
import type { FrameData, LayerData } from '../canvas-core/types';

function FrameThumbnail({ frame, backgroundLayer, size, revision }: { frame: FrameData; backgroundLayer: LayerData; size: number; revision: number }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const scale = Math.max(1, Math.floor(54 / size));
    canvas.width = size * scale;
    canvas.height = size * scale;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        let color = null;
        for (const layer of [backgroundLayer, ...frame.layers]) {
          if (!layer.visible) continue;
          const pixel = layer.pixels[y]?.[x];
          if (pixel && pixel[3] > 0) color = pixel;
        }
        if (color) {
          ctx.fillStyle = rgbaToHex(color);
          ctx.fillRect(x * scale, y * scale, scale, scale);
        } else {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#303033' : '#28282b';
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }
  }, [backgroundLayer, frame, revision, size]);

  return <canvas ref={ref} style={{ imageRendering: 'pixelated', maxWidth: 68, maxHeight: 54 }} />;
}

export function FramePanel() {
  const sdk = useCanvasStore(s => s.sdk);
  const executeCommands = useCanvasStore(s => s.executeCommands);
  const setCurrentFrame = useCanvasStore(s => s.setCurrentFrame);
  const isPlaying = useCanvasStore(s => s.isPlaying);
  const fps = useCanvasStore(s => s.fps);
  const togglePlayback = useCanvasStore(s => s.togglePlayback);
  const setPlaying = useCanvasStore(s => s.setPlaying);
  const setFps = useCanvasStore(s => s.setFps);
  const nextFrame = useCanvasStore(s => s.nextFrame);
  const previousFrame = useCanvasStore(s => s.previousFrame);
  const revision = useCanvasStore(s => s.thumbnailRevision);

  const { frames, currentFrameIndex } = sdk.project;
  const backgroundLayer = ensureBackgroundLayer(sdk.project);

  const handleAddFrame = () => {
    executeCommands([{ type: 'frame.create' }], 'Create new frame');
  };

  const handleDuplicateFrame = (frameId: string) => {
    executeCommands([{ type: 'frame.duplicate', frameId }], 'Duplicate frame');
  };

  const handleDeleteFrame = (frameId: string) => {
    executeCommands([{ type: 'frame.delete', frameId }], 'Delete frame');
  };

  return (
    <div style={{
      display: 'flex',
      flexDirection: 'column',
      gap: 8,
      padding: '12px 12px 10px',
      minWidth: 0,
      minHeight: 0,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#d7d7d9', fontSize: 13 }}>
        <span style={{ fontWeight: 500 }}>Timeline</span>
        <button onClick={togglePlayback} className="oc-soft-button" style={{ padding: '6px 9px' }}>
          {isPlaying ? 'Ⅱ' : '▶'}
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            setCurrentFrame(frames[0].id);
          }}
          className="oc-soft-button"
          style={{ padding: '6px 9px' }}
        >
          |◀
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            previousFrame();
          }}
          className="oc-soft-button"
          style={{ padding: '6px 9px' }}
        >
          ◀|
        </button>
        <button
          onClick={() => {
            setPlaying(false);
            nextFrame();
          }}
          className="oc-soft-button"
          style={{ padding: '6px 9px' }}
        >
          ▶|
        </button>
        <label style={{ display: 'flex', alignItems: 'center', gap: 6, marginLeft: 6, color: '#aaa' }}>
          FPS
          <select
            value={fps}
            onChange={e => setFps(Number(e.target.value))}
            style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.12)', borderRadius: 5, color: '#ddd', padding: '5px 7px', opacity: 1 }}
          >
            {[6, 8, 10, 12, 15, 24].map(value => (
              <option key={value} value={value}>{value}</option>
            ))}
          </select>
        </label>
      </div>
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 8, minWidth: 0, overflowX: 'auto', paddingBottom: 2 }}>
        {frames.map((f, i) => (
          <div
            key={f.id}
            onClick={() => setCurrentFrame(f.id)}
            style={{
              width: 98,
              flex: '0 0 auto',
              cursor: 'pointer',
              color: i === currentFrameIndex ? '#7cc7ff' : '#c8c8ca',
            }}
          >
            <div style={{
              height: 90,
              display: 'grid',
              placeItems: 'center',
              position: 'relative',
              background: 'rgba(255,255,255,0.045)',
              border: i === currentFrameIndex ? '1px solid #168fff' : '1px solid rgba(255,255,255,0.08)',
              borderRadius: 6,
              boxShadow: i === currentFrameIndex ? '0 0 0 1px rgba(22,143,255,0.35) inset' : 'none',
            }}>
              <FrameThumbnail frame={f} backgroundLayer={backgroundLayer} size={sdk.project.size} revision={revision} />
              <span style={{ position: 'absolute', right: 7, bottom: 5, fontSize: 12, color: '#d7d7d9' }}>{i + 1}</span>
            </div>
            <div style={{ textAlign: 'center', marginTop: 6, fontSize: 13 }}>{i + 1}</div>
            <div style={{ display: 'flex', justifyContent: 'center', gap: 8, height: 18 }}>
              <button
                onClick={(e) => { e.stopPropagation(); handleDuplicateFrame(f.id); }}
                style={{ background: 'none', border: 'none', color: '#777', cursor: 'pointer', fontSize: 11, padding: 0 }}
                title="Duplicate"
              >
                copy
              </button>
              {frames.length > 1 && (
                <button
                  onClick={(e) => { e.stopPropagation(); handleDeleteFrame(f.id); }}
                  style={{ background: 'none', border: 'none', color: '#777', cursor: 'pointer', fontSize: 11, padding: 0 }}
                  title="Delete"
                >
                  del
                </button>
              )}
            </div>
          </div>
        ))}
        <button
          onClick={handleAddFrame}
          style={{
            width: 98,
            height: 90,
            flex: '0 0 auto',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            background: 'transparent',
            border: '1px dashed rgba(255,255,255,0.16)',
            borderRadius: 6,
            color: '#aaa',
            cursor: 'pointer',
            fontSize: 36,
          }}
        >
          +
        </button>
      </div>
    </div>
  );
}
