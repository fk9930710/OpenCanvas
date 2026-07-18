import type { RGBA } from './types';

export function addColor(palette: RGBA[], color: RGBA): number {
  palette.push([...color]);
  return palette.length - 1;
}

export function removeColor(palette: RGBA[], index: number): void {
  if (index >= 0 && index < palette.length) {
    palette.splice(index, 1);
  }
}

export function setColor(palette: RGBA[], index: number, color: RGBA): void {
  if (index >= 0 && index < palette.length) {
    palette[index] = [...color];
  }
}

export function replaceAll(palette: RGBA[], colors: RGBA[]): void {
  palette.length = 0;
  palette.push(...colors.map(c => [...c] as RGBA));
}

export function rgbaToHex(color: RGBA): string {
  const [r, g, b] = color;
  return `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
}

export function rgbaEquals(a: RGBA, b: RGBA): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2] && a[3] === b[3];
}

export function hexToRgba(hex: string): RGBA {
  const h = hex.replace('#', '');
  return [
    parseInt(h.slice(0, 2), 16),
    parseInt(h.slice(2, 4), 16),
    parseInt(h.slice(4, 6), 16),
    255,
  ];
}
