import { createProject, ensureBackgroundLayer, type Project } from '../canvas-core/project';
import { createHistory, type History, type HistorySnapshot, pushEntry, undo, redo, toggleSkip, toggleCommandSkip } from '../canvas-core/history';
import { createSelection } from '../canvas-core/selection';
import { executeCommands } from '../command-api/executor';
import type { Command, CommandBatch } from '../command-api/types';
import type { CanvasSize, ToolType, RGBA, Selection } from '../canvas-core/types';

function rebuildProject(sdk: CanvasSDK): void {
  sdk.project = createProject(sdk.project.name, sdk.project.size, sdk.project.paletteSize);
  sdk.selection = createSelection();
  for (let i = 0; i <= sdk.history.cursor; i++) {
    const e = sdk.history.entries[i];
    if (!e.skipped) {
      executeCommands(sdk.project, e.commands, { selection: sdk.selection });
    }
  }
}

function cloneProject(project: Project): Project {
  const backgroundLayer = ensureBackgroundLayer(project);

  return {
    name: project.name,
    size: project.size,
    frames: project.frames.map(frame => ({
      id: frame.id,
      name: frame.name,
      layers: frame.layers.map(layer => ({
        id: layer.id,
        name: layer.name,
        visible: layer.visible,
        pixels: layer.pixels.map(row => row.map(pixel => [...pixel] as RGBA)),
      })),
    })),
    currentFrameIndex: project.currentFrameIndex,
    palette: project.palette.map(color => [...color] as RGBA),
    paletteSize: project.paletteSize,
    activeLayerId: project.activeLayerId,
    backgroundLayer: {
      id: backgroundLayer.id,
      name: backgroundLayer.name,
      visible: backgroundLayer.visible,
      pixels: backgroundLayer.pixels.map(row => row.map(pixel => [...pixel] as RGBA)),
    },
  };
}

function cloneSelection(selection: Selection): Selection {
  return { ...selection };
}

function snapshot(sdk: CanvasSDK): HistorySnapshot {
  return {
    project: cloneProject(sdk.project),
    selection: cloneSelection(sdk.selection),
  };
}

function restoreSnapshot(sdk: CanvasSDK, state: HistorySnapshot): void {
  sdk.project = cloneProject(state.project);
  sdk.selection = cloneSelection(state.selection);
}

export interface CanvasSDK {
  project: Project;
  history: History;
  selection: Selection;
  activeTool: ToolType;
  selectedColor: RGBA;

  execute(commands: Command[], description: string): void;
  executeBatch(batch: CommandBatch): void;
  beginTransaction(): void;
  executeTransient(commands: Command[]): void;
  commitTransaction(commands: Command[], description: string): void;
  undo(): void;
  redo(): void;

  setTool(tool: ToolType): void;
  setColor(color: RGBA): void;
  setCurrentFrame(frameId: string): void;
  resize(size: CanvasSize): void;
  skipCommand(entryId: string): void;
  toggleCommandSkip(entryId: string, commandIndex: number): void;

  subscribe(listener: () => void): () => void;
  notify(): void;
}

type Listener = () => void;

export function createCanvasSDK(
  name?: string,
  size?: CanvasSize,
  paletteSize?: number
): CanvasSDK {
  const listeners = new Set<Listener>();
  let transactionBefore: HistorySnapshot | null = null;

  const sdk: CanvasSDK = {
    project: createProject(name, size, paletteSize),
    history: createHistory(),
    selection: createSelection(),
    activeTool: 'pencil',
    selectedColor: [0, 0, 0, 255] as RGBA,

    execute(commands, description) {
      const before = snapshot(sdk);
      executeCommands(sdk.project, commands, { selection: sdk.selection });
      const after = snapshot(sdk);
      pushEntry(sdk.history, commands, description, before, after);
      sdk.notify();
    },

    executeBatch(batch) {
      sdk.execute(batch.commands, batch.description);
    },

    beginTransaction() {
      transactionBefore = snapshot(sdk);
    },

    executeTransient(commands) {
      executeCommands(sdk.project, commands, { selection: sdk.selection });
      sdk.notify();
    },

    commitTransaction(commands, description) {
      if (commands.length === 0) {
        transactionBefore = null;
        return;
      }
      const before = transactionBefore ?? snapshot(sdk);
      const after = snapshot(sdk);
      pushEntry(sdk.history, commands, description, before, after);
      transactionBefore = null;
      sdk.notify();
    },

    undo() {
      const entry = undo(sdk.history);
      if (entry?.before) {
        restoreSnapshot(sdk, entry.before);
      } else if (entry && !entry.skipped) {
        rebuildProject(sdk);
      }
      sdk.notify();
    },

    redo() {
      const entry = redo(sdk.history);
      if (entry?.after) {
        restoreSnapshot(sdk, entry.after);
      } else if (entry && !entry.skipped) {
        executeCommands(sdk.project, entry.commands, { selection: sdk.selection });
      }
      sdk.notify();
    },

    setTool(tool) {
      sdk.activeTool = tool;
      sdk.notify();
    },

    setColor(color) {
      sdk.selectedColor = color;
      sdk.notify();
    },

    setCurrentFrame(frameId) {
      const frameIndex = sdk.project.frames.findIndex(frame => frame.id === frameId);
      if (frameIndex === -1) return;
      sdk.project.currentFrameIndex = frameIndex;
      sdk.project.activeLayerId = sdk.project.frames[frameIndex].layers[0]?.id ?? null;
      sdk.notify();
    },

    resize(size) {
      sdk.project = createProject(sdk.project.name, size, sdk.project.paletteSize);
      sdk.selection = createSelection();
      sdk.notify();
    },

    skipCommand(entryId) {
      toggleSkip(sdk.history, entryId);
      rebuildProject(sdk);
      sdk.notify();
    },

    toggleCommandSkip(entryId, commandIndex) {
      toggleCommandSkip(sdk.history, entryId, commandIndex);
      rebuildProject(sdk);
      sdk.notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },

    notify() {
      listeners.forEach(fn => fn());
    },
  };

  return sdk;
}
