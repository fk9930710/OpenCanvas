import type { Tool } from '../types';

export const eraserTool: Tool = {
  type: 'eraser',
  onPointerDown(x, y) {
    return [{ type: 'draw.eraser', x, y }];
  },
  onPointerMove(x, y) {
    return [{ type: 'draw.eraser', x, y }];
  },
  onPointerUp() {
    return [];
  },
};
