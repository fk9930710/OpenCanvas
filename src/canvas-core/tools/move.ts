import type { Tool, Point } from '../types';

export const moveTool: Tool = {
  type: 'move',
  startPoint: null as Point | null,

  onPointerDown(x, y) {
    this.startPoint = { x, y };
    return [];
  },
  onPointerMove() {
    return [];
  },
  onPointerUp(x, y) {
    if (!this.startPoint) return [];
    const dx = x - this.startPoint.x;
    const dy = y - this.startPoint.y;
    this.startPoint = null;
    if (dx === 0 && dy === 0) return [];
    return [{ type: 'move.pixels', dx, dy }];
  },
};
