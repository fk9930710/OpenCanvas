import type { CanvasSize, RGBA, FrameData, LayerData } from './types';
import { DEFAULT_CANVAS_SIZE, PALETTE_PRESETS } from './constants';
import { createLayer, createLayerId, normalizeLayer } from './layer';
import type { Layer } from './types';

let frameIdCounter = 0;

function createFrameId(): string {
  return `frame_${++frameIdCounter}`;
}

function createDefaultFrame(size: number): FrameData {
  const layer = createLayer(size, 'Layer 1');
  return {
    id: createFrameId(),
    name: 'Frame 1',
    layers: [layerDataFromLayer(layer)],
  };
}

export function layerDataFromLayer(layer: Layer): LayerData {
  return {
    id: layer.id,
    name: layer.name,
    visible: layer.visible,
    pixels: layer.pixels.map(row => row.map(p => [...p] as RGBA)),
  };
}

export function layerFromData(data: LayerData): Layer {
  return {
    id: data.id,
    name: data.name,
    visible: data.visible,
    pixels: data.pixels.map(row => row.map(p => [...p] as RGBA)),
  };
}

export function normalizeLayerData(data: LayerData, size: number): LayerData {
  return layerDataFromLayer(normalizeLayer(layerFromData(data), size));
}

export interface Project {
  name: string;
  size: CanvasSize;
  frames: FrameData[];
  currentFrameIndex: number;
  palette: RGBA[];
  paletteSize: number;
  activeLayerId: string | null;
  backgroundLayer: LayerData;
}

export function createProject(name?: string, size?: CanvasSize, paletteSize?: number): Project {
  const s = size ?? DEFAULT_CANVAS_SIZE;
  const ps = paletteSize ?? 16;
  const frame = createDefaultFrame(s);
  const backgroundLayer = layerDataFromLayer(createLayer(s, 'Shared Background'));

  return {
    name: name ?? 'Untitled',
    size: s,
    frames: [frame],
    currentFrameIndex: 0,
    palette: [...PALETTE_PRESETS[ps]],
    paletteSize: ps,
    activeLayerId: frame.layers.length > 0 ? frame.layers[0].id : null,
    backgroundLayer,
  };
}

export function ensureBackgroundLayer(project: Project): LayerData {
  if (!project.backgroundLayer) {
    project.backgroundLayer = layerDataFromLayer(createLayer(project.size, 'Shared Background'));
  } else {
    project.backgroundLayer = normalizeLayerData(project.backgroundLayer, project.size);
  }
  return project.backgroundLayer;
}

export function currentFrame(project: Project): FrameData {
  return project.frames[project.currentFrameIndex];
}

export function currentLayers(project: Project): LayerData[] {
  return currentFrame(project).layers;
}

export function activeLayer(project: Project): LayerData | undefined {
  if (!project.activeLayerId) return undefined;
  const backgroundLayer = ensureBackgroundLayer(project);
  if (project.activeLayerId === backgroundLayer.id) return backgroundLayer;
  return currentLayers(project).find(l => l.id === project.activeLayerId);
}

export function addLayerToFrame(project: Project, frameIndex: number, name?: string): LayerData {
  const layerName = name ?? `Layer ${project.frames[frameIndex].layers.length + 1}`;
  const layer = createLayer(project.size, layerName);
  const data = layerDataFromLayer(layer);
  project.frames[frameIndex].layers.push(data);
  return data;
}

export function removeLayerFromFrame(project: Project, frameIndex: number, layerId: string): void {
  const layers = project.frames[frameIndex].layers;
  const idx = layers.findIndex(l => l.id === layerId);
  if (idx !== -1) {
    layers.splice(idx, 1);
    if (project.activeLayerId === layerId) {
      project.activeLayerId = layers.length > 0 ? layers[layers.length - 1].id : null;
    }
  }
}

export function duplicateFrame(project: Project, frameId: string): FrameData | null {
  const idx = project.frames.findIndex(f => f.id === frameId);
  if (idx === -1) return null;

  const src = project.frames[idx];
  const newFrame: FrameData = {
    id: createFrameId(),
    name: `${src.name} (copy)`,
    layers: src.layers.map(l => ({
      id: createLayerId(),
      name: l.name,
      visible: l.visible,
      pixels: l.pixels.map(row => row.map(p => [...p] as RGBA)),
    })),
  };

  project.frames.splice(idx + 1, 0, newFrame);
  return newFrame;
}

export function deleteFrame(project: Project, frameId: string): boolean {
  if (project.frames.length <= 1) return false;
  const idx = project.frames.findIndex(f => f.id === frameId);
  if (idx === -1) return false;
  project.frames.splice(idx, 1);
  if (project.currentFrameIndex >= project.frames.length) {
    project.currentFrameIndex = project.frames.length - 1;
  }
  project.activeLayerId = currentFrame(project).layers[0]?.id ?? null;
  return true;
}
