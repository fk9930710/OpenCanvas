import type { Tool, Point } from '../types';

export const rectTool: Tool = {
  type: 'rectangle',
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
      type: 'draw.rect' as const,
      from: this.startPoint,
      to: { x, y },
      color,
      fill: false,
    };
    this.startPoint = null;
    return [cmd];
  },
};
