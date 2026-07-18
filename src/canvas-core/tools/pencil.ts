import type { Tool } from '../types';

export const pencilTool: Tool = {
  type: 'pencil',
  onPointerDown(x, y, color) {
    return [{ type: 'draw.pixel', x, y, color }];
  },
  onPointerMove(x, y, color) {
    return [{ type: 'draw.pixel', x, y, color }];
  },
  onPointerUp() {
    return [];
  },
};
