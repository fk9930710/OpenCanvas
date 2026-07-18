import type { Tool } from '../types';

export const fillTool: Tool = {
  type: 'fill',
  onPointerDown(x, y, color) {
    return [{ type: 'fill.region', x, y, color }];
  },
  onPointerMove() {
    return [];
  },
  onPointerUp() {
    return [];
  },
};
