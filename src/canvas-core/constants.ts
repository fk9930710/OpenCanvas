import type { CanvasSize, RGBA } from './types';

export const CANVAS_SIZES: CanvasSize[] = [16, 32, 64, 128];

export const DEFAULT_CANVAS_SIZE: CanvasSize = 32;

export const PALETTE_16: RGBA[] = [
  [0, 0, 0, 255],
  [255, 255, 255, 255],
  [136, 0, 0, 255],
  [170, 255, 238, 255],
  [204, 68, 204, 255],
  [0, 204, 85, 255],
  [0, 0, 170, 255],
  [238, 238, 119, 255],
  [221, 136, 85, 255],
  [102, 68, 0, 255],
  [255, 119, 119, 255],
  [51, 51, 51, 255],
  [119, 119, 119, 255],
  [170, 255, 102, 255],
  [0, 136, 255, 255],
  [187, 187, 187, 255],
];

export const PALETTE_32: RGBA[] = [
  ...PALETTE_16,
  [180, 124, 48, 255],
  [100, 200, 200, 255],
  [255, 180, 100, 255],
  [200, 100, 200, 255],
  [100, 200, 100, 255],
  [200, 200, 100, 255],
  [100, 100, 200, 255],
  [200, 100, 100, 255],
  [150, 150, 150, 255],
  [50, 50, 50, 255],
  [255, 200, 200, 255],
  [200, 255, 200, 255],
  [200, 200, 255, 255],
  [255, 255, 200, 255],
  [200, 255, 255, 255],
  [255, 200, 255, 255],
];

export const PALETTE_64: RGBA[] = [
  ...PALETTE_32,
  ...Array.from({ length: 32 }, (_, i) => {
    const v = Math.floor((i / 32) * 255);
    return [v, v, v, 255] as RGBA;
  }),
];

export const PALETTE_PRESETS: Record<number, RGBA[]> = {
  16: PALETTE_16,
  32: PALETTE_32,
  64: PALETTE_64,
};

export const CLEAR_COLOR: RGBA = [0, 0, 0, 0];
