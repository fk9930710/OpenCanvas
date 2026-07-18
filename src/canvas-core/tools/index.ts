import type { Tool, ToolType } from '../types';
import { pencilTool } from './pencil';
import { eraserTool } from './eraser';
import { fillTool } from './fill';
import { lineTool } from './line';
import { rectTool } from './rect';
import { moveTool } from './move';
import { eyedropperTool } from './eyedropper';

export const tools: Record<ToolType, Tool> = {
  pencil: pencilTool,
  eraser: eraserTool,
  fill: fillTool,
  line: lineTool,
  rectangle: rectTool,
  move: moveTool,
  eyedropper: eyedropperTool,
};

export function getTool(type: ToolType): Tool {
  return tools[type];
}
