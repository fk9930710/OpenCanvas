import type { Layer, RGBA, Pixel } from './types';
import { CLEAR_COLOR } from './constants';

let layerIdCounter = 0;

export function createLayerId(): string {
  return `layer_${++layerIdCounter}`;
}

export function createLayer(size: number, name?: string): Layer {
  const pixels: RGBA[][] = Array.from({ length: size }, () =>
    Array.from({ length: size }, () => [...CLEAR_COLOR] as RGBA)
  );
  return {
    id: createLayerId(),
    name: name ?? `Layer ${layerIdCounter}`,
    visible: true,
    pixels,
  };
}

export function cloneLayer(layer: Layer): Layer {
  return {
    id: createLayerId(),
    name: layer.name,
    visible: layer.visible,
    pixels: layer.pixels.map(row => row.map(pixel => [...pixel] as RGBA)),
  };
}

export function normalizeLayer(layer: Layer, size: number): Layer {
  const pixels: RGBA[][] = Array.from({ length: size }, (_, y) =>
    Array.from({ length: size }, (_, x) => {
      const pixel = layer.pixels[y]?.[x];
      return pixel ? [...pixel] as RGBA : [...CLEAR_COLOR] as RGBA;
    })
  );

  layer.pixels = pixels;
  return layer;
}

export function setPixel(layer: Layer, x: number, y: number, color: RGBA): void {
  const size = layer.pixels.length;
  if (x < 0 || x >= size || y < 0 || y >= size) return;
  layer.pixels[y][x] = [...color];
}

export function getPixel(layer: Layer, x: number, y: number): RGBA | null {
  const size = layer.pixels.length;
  if (x < 0 || x >= size || y < 0 || y >= size) return null;
  return layer.pixels[y]?.[x] ?? null;
}

export function clearLayer(layer: Layer): void {
  const size = layer.pixels.length;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      layer.pixels[y][x] = [...CLEAR_COLOR];
    }
  }
}

export function floodFill(layer: Layer, startX: number, startY: number, fillColor: RGBA): Pixel[] {
  const size = layer.pixels.length;
  const targetColor = getPixel(layer, startX, startY);
  if (!targetColor) return [];
  if (
    targetColor[0] === fillColor[0] &&
    targetColor[1] === fillColor[1] &&
    targetColor[2] === fillColor[2] &&
    targetColor[3] === fillColor[3]
  ) {
    return [];
  }

  const changed: Pixel[] = [];
  const stack: [number, number][] = [[startX, startY]];
  const visited = new Set<number>();

  while (stack.length > 0) {
    const [x, y] = stack.pop()!;
    if (x < 0 || x >= size || y < 0 || y >= size) continue;

    const key = y * size + x;
    if (visited.has(key)) continue;
    visited.add(key);

    const pixel = getPixel(layer, x, y);
    if (!pixel) continue;
    if (
      pixel[0] !== targetColor[0] ||
      pixel[1] !== targetColor[1] ||
      pixel[2] !== targetColor[2] ||
      pixel[3] !== targetColor[3]
    ) {
      continue;
    }

    layer.pixels[y][x] = [...fillColor];
    changed.push({ x, y, color: fillColor });

    stack.push([x + 1, y]);
    stack.push([x - 1, y]);
    stack.push([x, y + 1]);
    stack.push([x, y - 1]);
  }

  return changed;
}

export function drawLineOnLayer(
  layer: Layer,
  x0: number, y0: number,
  x1: number, y1: number,
  color: RGBA
): Pixel[] {
  const changed: Pixel[] = [];
  const dx = Math.abs(x1 - x0);
  const dy = -Math.abs(y1 - y0);
  const sx = x0 < x1 ? 1 : -1;
  const sy = y0 < y1 ? 1 : -1;
  let err = dx + dy;

  let cx = x0;
  let cy = y0;

  while (true) {
    setPixel(layer, cx, cy, color);
    changed.push({ x: cx, y: cy, color });

    if (cx === x1 && cy === y1) break;
    const e2 = 2 * err;
    if (e2 >= dy) {
      err += dy;
      cx += sx;
    }
    if (e2 <= dx) {
      err += dx;
      cy += sy;
    }
  }

  return changed;
}

export function drawRectOnLayer(
  layer: Layer,
  x0: number, y0: number,
  x1: number, y1: number,
  color: RGBA,
  fill: boolean
): Pixel[] {
  const changed: Pixel[] = [];
  const minX = Math.min(x0, x1);
  const maxX = Math.max(x0, x1);
  const minY = Math.min(y0, y1);
  const maxY = Math.max(y0, y1);

  for (let y = minY; y <= maxY; y++) {
    for (let x = minX; x <= maxX; x++) {
      if (fill || x === minX || x === maxX || y === minY || y === maxY) {
        setPixel(layer, x, y, color);
        changed.push({ x, y, color });
      }
    }
  }

  return changed;
}
