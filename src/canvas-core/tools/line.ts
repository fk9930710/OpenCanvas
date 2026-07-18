import type { Tool, Point } from '../types';

export const lineTool: Tool = {
  type: 'line',
  startPoint: null as Point | null,

  onPointerDown(x, y) {
    this.startPoint = { x, y };
    return [];
  },
  onPointerMove() {
    return [];
  },
  onPointerUp(x, y, color) {
    if (!this.startPoint) return [];
    const cmd = {
      type: 'draw.line' as const,
      from: this.startPoint,
      to: { x, y },
      color,
    };
    this.startPoint = null;
    return [cmd];
  },
};
