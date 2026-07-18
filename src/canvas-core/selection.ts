import type { Selection, RGBA } from './types';
import type { LayerData } from './types';

export function createSelection(): Selection {
  return {
    x: 0,
    y: 0,
    width: 0,
    height: 0,
    active: false,
  };
}

export function setSelection(
  sel: Selection,
  x: number,
  y: number,
  width: number,
  height: number
): void {
  sel.x = x;
  sel.y = y;
  sel.width = width;
  sel.height = height;
  sel.active = width > 0 && height > 0;
}

export function clearSelection(sel: Selection): void {
  sel.active = false;
}

export function moveSelection(sel: Selection, dx: number, dy: number): void {
  sel.x += dx;
  sel.y += dy;
}

export function movePixelsInLayer(
  layer: LayerData,
  sel: Selection,
  dx: number,
  dy: number
): void {
  if (!sel.active) return;

  const size = layer.pixels.length;
  const pixels: (RGBA | null)[][] = Array.from({ length: size }, () =>
    Array(size).fill(null)
  );

  for (let y = sel.y; y < sel.y + sel.height && y < size; y++) {
    for (let x = sel.x; x < sel.x + sel.width && x < size; x++) {
      if (y >= 0 && x >= 0) {
        pixels[y][x] = layer.pixels[y][x];
        layer.pixels[y][x] = [0, 0, 0, 0];
      }
    }
  }

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const px = pixels[y][x];
      if (px) {
        const newX = x + dx;
        const newY = y + dy;
        if (newX >= 0 && newX < size && newY >= 0 && newY < size) {
          layer.pixels[newY][newX] = px;
        }
      }
    }
  }
}
