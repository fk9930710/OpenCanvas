export type CanvasSize = 16 | 32 | 64 | 128;

export type RGBA = [number, number, number, number];

export interface Pixel {
  x: number;
  y: number;
  color: RGBA;
}

export interface Layer {
  id: string;
  name: string;
  visible: boolean;
  pixels: RGBA[][];
}

export interface Selection {
  x: number;
  y: number;
  width: number;
  height: number;
  active: boolean;
}

export interface ProjectData {
  name: string;
  size: CanvasSize;
  layers: LayerData[];
  palette: RGBA[];
  currentFrame: number;
  frames: FrameData[];
}

export interface LayerData {
  id: string;
  name: string;
  visible: boolean;
  pixels: RGBA[][];
}

export interface FrameData {
  id: string;
  name: string;
  layers: LayerData[];
}

export type ToolType = 'pencil' | 'eraser' | 'fill' | 'line' | 'rectangle' | 'move' | 'eyedropper';

export type CommandType =
  | 'draw.pixel'
  | 'draw.line'
  | 'draw.rect'
  | 'fill.region'
  | 'draw.eraser'
  | 'layer.create'
  | 'layer.delete'
  | 'layer.rename'
  | 'layer.toggle'
  | 'layer.move'
  | 'layer.duplicate'
  | 'selection.set'
  | 'selection.clear'
  | 'selection.move'
  | 'palette.set'
  | 'palette.add'
  | 'palette.remove'
  | 'palette.replace'
  | 'frame.create'
  | 'frame.duplicate'
  | 'frame.delete'
  | 'move.pixels';

export interface BaseCommand {
  type: CommandType;
  timestamp?: number;
  description?: string;
  skip?: boolean;
}

export interface DrawPixelCommand extends BaseCommand {
  type: 'draw.pixel';
  x: number;
  y: number;
  color: RGBA;
  layerId?: string;
}

export interface DrawLineCommand extends BaseCommand {
  type: 'draw.line';
  from: Point;
  to: Point;
  color: RGBA;
  layerId?: string;
}

export interface DrawRectCommand extends BaseCommand {
  type: 'draw.rect';
  from: Point;
  to: Point;
  color: RGBA;
  fill: boolean;
  layerId?: string;
}

export interface DrawFillCommand extends BaseCommand {
  type: 'fill.region';
  x: number;
  y: number;
  color: RGBA;
  layerId?: string;
}

export interface DrawEraserCommand extends BaseCommand {
  type: 'draw.eraser';
  x: number;
  y: number;
  layerId?: string;
}

export interface LayerCreateCommand extends BaseCommand {
  type: 'layer.create';
  name?: string;
}

export interface LayerDeleteCommand extends BaseCommand {
  type: 'layer.delete';
  layerId: string;
}

export interface LayerRenameCommand extends BaseCommand {
  type: 'layer.rename';
  layerId: string;
  name: string;
}

export interface LayerToggleCommand extends BaseCommand {
  type: 'layer.toggle';
  layerId: string;
  visible: boolean;
}

export interface LayerMoveCommand extends BaseCommand {
  type: 'layer.move';
  layerId: string;
  targetIndex: number;
}

export interface LayerDuplicateCommand extends BaseCommand {
  type: 'layer.duplicate';
  layerId: string;
}

export interface SelectionSetCommand extends BaseCommand {
  type: 'selection.set';
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SelectionClearCommand extends BaseCommand {
  type: 'selection.clear';
}

export interface SelectionMoveCommand extends BaseCommand {
  type: 'selection.move';
  dx: number;
  dy: number;
}

export interface PaletteSetCommand extends BaseCommand {
  type: 'palette.set';
  index: number;
  color: RGBA;
}

export interface PaletteAddCommand extends BaseCommand {
  type: 'palette.add';
  color: RGBA;
}

export interface PaletteRemoveCommand extends BaseCommand {
  type: 'palette.remove';
  index: number;
}

export interface PaletteReplaceCommand extends BaseCommand {
  type: 'palette.replace';
  colors: RGBA[];
}

export interface FrameCreateCommand extends BaseCommand {
  type: 'frame.create';
  name?: string;
}

export interface FrameDuplicateCommand extends BaseCommand {
  type: 'frame.duplicate';
  frameId: string;
}

export interface FrameDeleteCommand extends BaseCommand {
  type: 'frame.delete';
  frameId: string;
}

export interface MovePixelsCommand extends BaseCommand {
  type: 'move.pixels';
  dx: number;
  dy: number;
  layerId?: string;
}

export type Command =
  | DrawPixelCommand
  | DrawLineCommand
  | DrawRectCommand
  | DrawFillCommand
  | DrawEraserCommand
  | LayerCreateCommand
  | LayerDeleteCommand
  | LayerRenameCommand
  | LayerToggleCommand
  | LayerMoveCommand
  | LayerDuplicateCommand
  | SelectionSetCommand
  | SelectionClearCommand
  | SelectionMoveCommand
  | PaletteSetCommand
  | PaletteAddCommand
  | PaletteRemoveCommand
  | PaletteReplaceCommand
  | FrameCreateCommand
  | FrameDuplicateCommand
  | FrameDeleteCommand
  | MovePixelsCommand;

export interface Point {
  x: number;
  y: number;
}

export interface Tool {
  type: ToolType;
  onPointerDown: (x: number, y: number, color: RGBA) => Command[];
  onPointerMove: (x: number, y: number, color: RGBA) => Command[];
  onPointerUp: (x: number, y: number, color: RGBA) => Command[];
  startPoint?: Point | null;
}
