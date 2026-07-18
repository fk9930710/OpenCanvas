import type { LayerData, RGBA } from './types';
import type { PersistedProject } from '../stores/persistence';

const TRANSPARENT_KEY = '__transparent__';

interface PaletteResult {
  colors: Array<[number, number, number]>;
  colorToIndex: Map<string, number>;
  hasTransparency: boolean;
}

function colorKey(color: RGBA): string {
  return `${color[0]},${color[1]},${color[2]}`;
}

function quantizedKey(color: RGBA, hasTransparency: boolean): string {
  const r = color[0] & 0xe0;
  const g = color[1] & 0xe0;
  const b = hasTransparency ? color[2] & 0x80 : color[2] & 0xc0;
  return `${Math.min(255, r + 16)},${Math.min(255, g + 16)},${Math.min(255, b + (hasTransparency ? 64 : 32))}`;
}

function composePixel(layers: LayerData[], x: number, y: number): RGBA {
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

function collectPalette(project: PersistedProject): PaletteResult {
  const hasTransparency = project.frames.some(frame => {
    const layers = project.backgroundLayer ? [project.backgroundLayer, ...frame.layers] : frame.layers;
    for (let y = 0; y < project.size; y++) {
      for (let x = 0; x < project.size; x++) {
        if (composePixel(layers, x, y)[3] === 0) return true;
      }
    }
    return false;
  });

  const colors: Array<[number, number, number]> = [];
  const colorToIndex = new Map<string, number>();
  if (hasTransparency) {
    colors.push([0, 0, 0]);
    colorToIndex.set(TRANSPARENT_KEY, 0);
  }

  for (const frame of project.frames) {
    const layers = project.backgroundLayer ? [project.backgroundLayer, ...frame.layers] : frame.layers;
    for (let y = 0; y < project.size; y++) {
      for (let x = 0; x < project.size; x++) {
        const color = composePixel(layers, x, y);
        if (color[3] === 0) continue;
        const key = colorKey(color);
        if (!colorToIndex.has(key)) {
          colorToIndex.set(key, colors.length);
          colors.push([color[0], color[1], color[2]]);
        }
      }
    }
  }

  if (colors.length <= 256) {
    return { colors, colorToIndex, hasTransparency };
  }

  const quantizedColors: Array<[number, number, number]> = [];
  const quantizedMap = new Map<string, number>();
  if (hasTransparency) {
    quantizedColors.push([0, 0, 0]);
    quantizedMap.set(TRANSPARENT_KEY, 0);
  }

  for (const frame of project.frames) {
    const layers = project.backgroundLayer ? [project.backgroundLayer, ...frame.layers] : frame.layers;
    for (let y = 0; y < project.size; y++) {
      for (let x = 0; x < project.size; x++) {
        const color = composePixel(layers, x, y);
        if (color[3] === 0) continue;
        const key = quantizedKey(color, hasTransparency);
        if (!quantizedMap.has(key)) {
          const rgb = key.split(',').map(Number) as [number, number, number];
          quantizedMap.set(key, quantizedColors.length);
          quantizedColors.push(rgb);
        }
      }
    }
  }

  return { colors: quantizedColors.slice(0, 256), colorToIndex: quantizedMap, hasTransparency };
}

function writeAscii(bytes: number[], value: string): void {
  for (let i = 0; i < value.length; i++) bytes.push(value.charCodeAt(i));
}

function writeU16(bytes: number[], value: number): void {
  bytes.push(value & 0xff, (value >> 8) & 0xff);
}

function writeSubBlocks(bytes: number[], data: number[]): void {
  for (let i = 0; i < data.length; i += 255) {
    const block = data.slice(i, i + 255);
    bytes.push(block.length, ...block);
  }
  bytes.push(0);
}

function makeColorTableSize(colorCount: number): number {
  let size = 2;
  while (size < colorCount) size *= 2;
  return Math.min(256, size);
}

function lzwEncode(indices: Uint8Array, minCodeSize: number): number[] {
  const clearCode = 1 << minCodeSize;
  const endCode = clearCode + 1;
  let nextCode = endCode + 1;
  let codeSize = minCodeSize + 1;
  let bitBuffer = 0;
  let bitLength = 0;
  const bytes: number[] = [];
  const dict = new Map<string, number>();

  const resetDict = () => {
    dict.clear();
    for (let i = 0; i < clearCode; i++) dict.set(String(i), i);
    nextCode = endCode + 1;
    codeSize = minCodeSize + 1;
  };

  const writeCode = (code: number) => {
    bitBuffer |= code << bitLength;
    bitLength += codeSize;
    while (bitLength >= 8) {
      bytes.push(bitBuffer & 0xff);
      bitBuffer >>= 8;
      bitLength -= 8;
    }
  };

  resetDict();
  writeCode(clearCode);

  let phrase = String(indices[0] ?? 0);
  for (let i = 1; i < indices.length; i++) {
    const next = indices[i];
    const candidate = `${phrase},${next}`;
    if (dict.has(candidate)) {
      phrase = candidate;
      continue;
    }

    writeCode(dict.get(phrase) ?? 0);
    if (nextCode < 4096) {
      dict.set(candidate, nextCode++);
      if (nextCode === (1 << codeSize) && codeSize < 12) {
        codeSize++;
      }
    } else {
      writeCode(clearCode);
      resetDict();
    }
    phrase = String(next);
  }

  writeCode(dict.get(phrase) ?? 0);
  writeCode(endCode);
  if (bitLength > 0) bytes.push(bitBuffer & 0xff);
  return bytes;
}

function indexedFrame(project: PersistedProject, layers: LayerData[], palette: PaletteResult, scale: number): Uint8Array {
  const width = project.size * scale;
  const data = new Uint8Array(width * width);

  for (let y = 0; y < project.size; y++) {
    for (let x = 0; x < project.size; x++) {
      const color = composePixel(layers, x, y);
      const key = color[3] === 0
        ? TRANSPARENT_KEY
        : palette.colorToIndex.has(colorKey(color))
          ? colorKey(color)
          : quantizedKey(color, palette.hasTransparency);
      const index = palette.colorToIndex.get(key) ?? 0;

      for (let sy = 0; sy < scale; sy++) {
        const row = (y * scale + sy) * width;
        for (let sx = 0; sx < scale; sx++) {
          data[row + x * scale + sx] = index;
        }
      }
    }
  }

  return data;
}

export function encodeProjectGif(project: PersistedProject, fps: number): Blob {
  const scale = Math.max(1, Math.ceil(512 / project.size));
  const width = project.size * scale;
  const palette = collectPalette(project);
  const tableSize = makeColorTableSize(palette.colors.length);
  const tablePower = Math.log2(tableSize);
  const minCodeSize = Math.max(2, tablePower);
  const delay = Math.max(2, Math.round(100 / Math.max(1, fps)));
  const bytes: number[] = [];

  writeAscii(bytes, 'GIF89a');
  writeU16(bytes, width);
  writeU16(bytes, width);
  bytes.push(0x80 | ((8 - 1) << 4) | (tablePower - 1));
  bytes.push(0);
  bytes.push(0);

  for (let i = 0; i < tableSize; i++) {
    const color = palette.colors[i] ?? [0, 0, 0];
    bytes.push(color[0], color[1], color[2]);
  }

  bytes.push(0x21, 0xff, 0x0b);
  writeAscii(bytes, 'NETSCAPE2.0');
  bytes.push(0x03, 0x01);
  writeU16(bytes, 0);
  bytes.push(0);

  for (const frame of project.frames) {
    const layers = project.backgroundLayer ? [project.backgroundLayer, ...frame.layers] : frame.layers;
    const indices = indexedFrame(project, layers, palette, scale);
    const gcePacked = palette.hasTransparency ? 0x09 : 0x08;
    bytes.push(0x21, 0xf9, 0x04, gcePacked);
    writeU16(bytes, delay);
    bytes.push(0);
    bytes.push(0);

    bytes.push(0x2c);
    writeU16(bytes, 0);
    writeU16(bytes, 0);
    writeU16(bytes, width);
    writeU16(bytes, width);
    bytes.push(0);
    bytes.push(minCodeSize);
    writeSubBlocks(bytes, lzwEncode(indices, minCodeSize));
  }

  bytes.push(0x3b);
  return new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
}

