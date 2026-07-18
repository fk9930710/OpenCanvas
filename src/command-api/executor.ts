import type { Project } from '../canvas-core/project';
import { currentFrame, activeLayer, addLayerToFrame, removeLayerFromFrame, duplicateFrame, deleteFrame, layerDataFromLayer, layerFromData, ensureBackgroundLayer } from '../canvas-core/project';
import { setPixel, floodFill, drawLineOnLayer, drawRectOnLayer } from '../canvas-core/layer';
import { createLayer, normalizeLayer } from '../canvas-core/layer';
import { setSelection, clearSelection, moveSelection, movePixelsInLayer } from '../canvas-core/selection';
import { addColor, removeColor, setColor, replaceAll } from '../canvas-core/palette';
import type { Command, Layer, Selection } from '../canvas-core/types';

interface ExecuteContext {
  selection?: Selection;
}

function getTargetLayer(project: Project, layerId?: string): Layer | null {
  const backgroundLayer = ensureBackgroundLayer(project);
  if (layerId) {
    if (layerId === backgroundLayer.id || layerId === 'background' || layerId === 'shared-background') {
      return normalizeLayer(layerFromData(backgroundLayer), project.size);
    }
    const frame = currentFrame(project);
    const layerData = frame.layers.find(l => l.id === layerId);
    return layerData ? normalizeLayer(layerFromData(layerData), project.size) : null;
  }
  const l = activeLayer(project);
  return l ? normalizeLayer(layerFromData(l), project.size) : null;
}

function syncLayerData(project: Project, layer: Layer): void {
  const backgroundLayer = ensureBackgroundLayer(project);
  if (layer.id === backgroundLayer.id) {
    project.backgroundLayer = layerDataFromLayer(layer);
    return;
  }

  const frame = currentFrame(project);
  const idx = frame.layers.findIndex(l => l.id === layer.id);
  if (idx !== -1) {
    frame.layers[idx] = layerDataFromLayer(layer);
  }
}

export function executeCommand(project: Project, command: Command, context: ExecuteContext = {}): void {
  const frame = currentFrame(project);

  switch (command.type) {
    case 'draw.pixel': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer) {
        setPixel(layer, command.x, command.y, command.color);
        syncLayerData(project, layer);
      }
      break;
    }
    case 'draw.line': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer) {
        drawLineOnLayer(layer, command.from.x, command.from.y, command.to.x, command.to.y, command.color);
        syncLayerData(project, layer);
      }
      break;
    }
    case 'draw.rect': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer) {
        drawRectOnLayer(layer, command.from.x, command.from.y, command.to.x, command.to.y, command.color, command.fill);
        syncLayerData(project, layer);
      }
      break;
    }
    case 'fill.region': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer) {
        floodFill(layer, command.x, command.y, command.color);
        syncLayerData(project, layer);
      }
      break;
    }
    case 'draw.eraser': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer) {
        setPixel(layer, command.x, command.y, [0, 0, 0, 0]);
        syncLayerData(project, layer);
      }
      break;
    }
    case 'layer.create': {
      const data = addLayerToFrame(project, project.currentFrameIndex, command.name);
      project.activeLayerId = data.id;
      break;
    }
    case 'layer.delete': {
      removeLayerFromFrame(project, project.currentFrameIndex, command.layerId);
      break;
    }
    case 'layer.rename': {
      const backgroundLayer = ensureBackgroundLayer(project);
      const l = backgroundLayer.id === command.layerId
        ? backgroundLayer
        : frame.layers.find(l => l.id === command.layerId);
      if (l) l.name = command.name;
      break;
    }
    case 'layer.toggle': {
      const backgroundLayer = ensureBackgroundLayer(project);
      const l = backgroundLayer.id === command.layerId
        ? backgroundLayer
        : frame.layers.find(l => l.id === command.layerId);
      if (l) l.visible = command.visible;
      break;
    }
    case 'layer.move': {
      const l = frame.layers.find(l => l.id === command.layerId);
      if (l) {
        const idx = frame.layers.indexOf(l);
        frame.layers.splice(idx, 1);
        const targetIndex = Math.max(0, Math.min(command.targetIndex, frame.layers.length));
        frame.layers.splice(targetIndex, 0, l);
      }
      break;
    }
    case 'selection.set': {
      if (context.selection) {
        setSelection(context.selection, command.x, command.y, command.width, command.height);
      }
      break;
    }
    case 'selection.clear': {
      if (context.selection) {
        clearSelection(context.selection);
      }
      break;
    }
    case 'selection.move': {
      if (context.selection) {
        moveSelection(context.selection, command.dx, command.dy);
      }
      break;
    }
    case 'move.pixels': {
      const layer = getTargetLayer(project, command.layerId);
      if (layer && context.selection) {
        const frame = currentFrame(project);
        const layerData = frame.layers.find(l => l.id === layer.id);
        if (layerData) {
          movePixelsInLayer(layerData, context.selection, command.dx, command.dy);
        }
      }
      break;
    }
    case 'palette.set': {
      setColor(project.palette, command.index, command.color);
      break;
    }
    case 'palette.add': {
      addColor(project.palette, command.color);
      break;
    }
    case 'palette.remove': {
      removeColor(project.palette, command.index);
      break;
    }
    case 'palette.replace': {
      replaceAll(project.palette, command.colors);
      break;
    }
    case 'frame.create': {
      const newLayer = createLayer(project.size);
      const newFrame = {
        id: `frame_${Date.now()}`,
        name: command.name ?? `Frame ${project.frames.length + 1}`,
        layers: [layerDataFromLayer(newLayer)],
      };
      project.frames.push(newFrame);
      project.currentFrameIndex = project.frames.length - 1;
      project.activeLayerId = newLayer.id;
      break;
    }
    case 'frame.duplicate': {
      const result = duplicateFrame(project, command.frameId);
      if (result) {
        project.currentFrameIndex = project.frames.indexOf(result);
        project.activeLayerId = result.layers[0]?.id ?? null;
      }
      break;
    }
    case 'frame.delete': {
      deleteFrame(project, command.frameId);
      break;
    }
  }
}

export function executeCommands(project: Project, commands: Command[], context: ExecuteContext = {}): void {
  for (const cmd of commands) {
    if ('skip' in cmd && cmd.skip) continue;
    executeCommand(project, cmd, context);
  }
}
