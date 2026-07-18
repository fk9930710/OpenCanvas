import { useRef, useEffect, useCallback } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { getTool } from '../canvas-core/tools';
import { currentFrame, ensureBackgroundLayer } from '../canvas-core/project';
import { rgbaToHex } from '../canvas-core/palette';
import type { Command } from '../command-api/types';
import type { Point, RGBA } from '../canvas-core/types';

const CLEAR_COLOR: RGBA = [0, 0, 0, 0];

export function Canvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawing = useRef(false);
  const lastPoint = useRef<Point | null>(null);
  const strokeCommands = useRef<Command[]>([]);
  const sdk = useCanvasStore(s => s.sdk);
  const zoom = useCanvasStore(s => s.zoom);
  const executeCommands = useCanvasStore(s => s.executeCommands);
  const beginTransaction = useCanvasStore(s => s.beginTransaction);
  const executeTransient = useCanvasStore(s => s.executeTransient);
  const commitTransaction = useCanvasStore(s => s.commitTransaction);
  const setColor = useCanvasStore(s => s.setColor);

  const samplePixel = useCallback((x: number, y: number): RGBA => {
    const size = sdk.project.size;
    if (x < 0 || y < 0 || x >= size || y >= size) return CLEAR_COLOR;

    const frame = currentFrame(sdk.project);
    let color: RGBA = CLEAR_COLOR;
    const backgroundLayer = ensureBackgroundLayer(sdk.project);

    for (const layer of [backgroundLayer, ...frame.layers]) {
      if (!layer.visible) continue;
      const p = layer.pixels[y]?.[x];
      if (p && p[3] > 0) {
        color = p;
      }
    }

    return [...color] as RGBA;
  }, [sdk]);

  const draw = useCallback(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;

    const size = sdk.project.size;
    const scale = zoom;

    c.width = size * scale;
    c.height = size * scale;
    ctx.imageSmoothingEnabled = false;

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const color = samplePixel(x, y);

        if (color[3] === 0) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#303033' : '#28282b';
          ctx.fillRect(x * scale, y * scale, scale, scale);
        } else {
          ctx.fillStyle = rgbaToHex(color as any);
          ctx.fillRect(x * scale, y * scale, scale, scale);
        }
      }
    }

    if (sdk.selection.active) {
      ctx.strokeStyle = '#00aaff';
      ctx.lineWidth = 2;
      ctx.strokeRect(
        sdk.selection.x * scale,
        sdk.selection.y * scale,
        sdk.selection.width * scale,
        sdk.selection.height * scale
      );
    }
  }, [sdk, zoom, samplePixel]);

  useEffect(() => {
    draw();
  }, [draw]);

  useEffect(() => {
    const unsub = sdk.subscribe(() => draw());
    return unsub;
  }, [sdk, draw]);

  const getPixelPos = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const rect = canvasRef.current!.getBoundingClientRect();
    const x = Math.floor((e.clientX - rect.left) / zoom);
    const y = Math.floor((e.clientY - rect.top) / zoom);
    return { x, y };
  };

  const handlePointerDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const { x, y } = getPixelPos(e);
    lastPoint.current = { x, y };
    strokeCommands.current = [];
    isDrawing.current = true;

    if (sdk.activeTool === 'eyedropper') {
      const color = samplePixel(x, y);
      if (color[3] > 0) {
        setColor(color);
      }
      isDrawing.current = false;
      lastPoint.current = null;
      return;
    }

    if (sdk.activeTool === 'pencil' || sdk.activeTool === 'eraser') {
      beginTransaction();
      const command: Command = sdk.activeTool === 'eraser'
        ? { type: 'draw.eraser', x, y }
        : { type: 'draw.pixel', x, y, color: sdk.selectedColor };
      strokeCommands.current.push(command);
      executeTransient([command]);
      return;
    }

    const tool = getTool(sdk.activeTool);
    const commands = tool.onPointerDown(x, y, sdk.selectedColor);
    if (commands.length > 0) {
      executeCommands(commands, `${sdk.activeTool} at (${x}, ${y})`);
    }
  };

  const handlePointerMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    const { x, y } = getPixelPos(e);
    const previous = lastPoint.current;

    if ((sdk.activeTool === 'pencil' || sdk.activeTool === 'eraser') && previous) {
      if (previous.x === x && previous.y === y) return;
      const color = sdk.activeTool === 'eraser' ? CLEAR_COLOR : sdk.selectedColor;
      const command: Command = {
        type: 'draw.line',
        from: previous,
        to: { x, y },
        color,
      };
      strokeCommands.current.push(command);
      executeTransient([command]);
      lastPoint.current = { x, y };
      return;
    }

    const tool = getTool(sdk.activeTool);
    const commands = tool.onPointerMove(x, y, sdk.selectedColor);
    if (commands.length > 0) {
      executeCommands(commands, `${sdk.activeTool} to (${x}, ${y})`);
    }
  };

  const handlePointerUp = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing.current) return;
    isDrawing.current = false;
    const { x, y } = getPixelPos(e);

    if (sdk.activeTool === 'pencil' || sdk.activeTool === 'eraser') {
      commitTransaction(strokeCommands.current, `${sdk.activeTool} stroke`);
      strokeCommands.current = [];
      lastPoint.current = null;
      return;
    }

    const tool = getTool(sdk.activeTool);
    const commands = tool.onPointerUp(x, y, sdk.selectedColor);
    if (commands.length > 0) {
      executeCommands(commands, `${sdk.activeTool} end at (${x}, ${y})`);
    }
    lastPoint.current = null;
  };

  return (
    <canvas
      ref={canvasRef}
      style={{
        imageRendering: 'pixelated',
        cursor: sdk.activeTool === 'eyedropper' ? 'copy' : 'crosshair',
        border: '1px solid rgba(255,255,255,0.12)',
        boxShadow: '0 20px 80px rgba(0,0,0,0.55)',
      }}
      onMouseDown={handlePointerDown}
      onMouseMove={handlePointerMove}
      onMouseUp={handlePointerUp}
      onMouseLeave={() => {
        if ((sdk.activeTool === 'pencil' || sdk.activeTool === 'eraser') && isDrawing.current) {
          commitTransaction(strokeCommands.current, `${sdk.activeTool} stroke`);
          strokeCommands.current = [];
        }
        isDrawing.current = false;
        lastPoint.current = null;
      }}
    />
  );
}
