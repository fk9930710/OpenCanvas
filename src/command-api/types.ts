import type { Command } from '../canvas-core/types';

export type {
  CommandType,
  DrawPixelCommand,
  DrawLineCommand,
  DrawRectCommand,
  DrawFillCommand,
  DrawEraserCommand,
  LayerCreateCommand,
  LayerDeleteCommand,
  LayerRenameCommand,
  LayerToggleCommand,
  LayerMoveCommand,
  LayerDuplicateCommand,
  SelectionSetCommand,
  SelectionClearCommand,
  SelectionMoveCommand,
  PaletteSetCommand,
  PaletteAddCommand,
  PaletteRemoveCommand,
  PaletteReplaceCommand,
  FrameCreateCommand,
  FrameDuplicateCommand,
  FrameDeleteCommand,
  MovePixelsCommand,
} from '../canvas-core/types';

export type { Command };

export interface CommandBatch {
  id: string;
  commands: Command[];
  description: string;
  timestamp: number;
}
