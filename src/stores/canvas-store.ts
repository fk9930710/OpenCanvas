import { create } from 'zustand';
import { createCanvasSDK, type CanvasSDK } from '../canvas-sdk';
import type { Command, CommandBatch } from '../command-api/types';
import type { CanvasSize, ToolType, RGBA } from '../canvas-core/types';
import { sendToAI } from '../ai';
import {
  loadFromStorage,
  loadWorkspaceFromIndexedDB,
  loadWorkspaceFromStorage,
  type PersistedWorkspace,
  restoreSDK,
  saveWorkspaceToStorage,
  serializeSDK,
  type PersistedState,
} from './persistence';

interface ProjectTab {
  id: string;
  sdk: CanvasSDK;
}

interface CanvasStore {
  sdk: CanvasSDK;
  projects: ProjectTab[];
  activeProjectId: string;
  zoom: number;
  version: number;
  thumbnailRevision: number;
  workspaceReady: boolean;
  isPlaying: boolean;
  fps: number;

  newProject: (size: CanvasSize, name?: string) => void;
  renameProject: (name: string) => void;
  switchProject: (projectId: string) => void;
  closeProject: (projectId: string) => void;
  setZoom: (zoom: number) => void;
  zoomIn: () => void;
  zoomOut: () => void;
  resetZoom: () => void;
  togglePlayback: () => void;
  setPlaying: (playing: boolean) => void;
  setFps: (fps: number) => void;
  nextFrame: () => void;
  previousFrame: () => void;
  executeCommands: (commands: Command[], description: string) => void;
  executeBatch: (batch: CommandBatch) => void;
  beginTransaction: () => void;
  executeTransient: (commands: Command[]) => void;
  commitTransaction: (commands: Command[], description: string) => void;
  undo: () => void;
  redo: () => void;
  setTool: (tool: ToolType) => void;
  setColor: (color: RGBA) => void;
  setActiveLayer: (layerId: string) => void;
  setCurrentFrame: (frameId: string) => void;
  resize: (size: CanvasSize) => void;
  skipCommand: (entryId: string) => void;
  toggleCommandSkip: (entryId: string, commandIndex: number) => void;
  importProject: (state: PersistedState) => void;
  hydrateWorkspace: () => Promise<void>;
  sendAIPrompt: (prompt: string) => Promise<void>;
}

function createProjectId(): string {
  return `project_${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

const sdk = createCanvasSDK();
const savedWorkspace = loadWorkspaceFromStorage();
const savedProject = savedWorkspace ? null : loadFromStorage();
if (!savedWorkspace && savedProject) {
  restoreSDK(sdk, savedProject);
}
const initialProjectId = savedWorkspace?.activeProjectId ?? createProjectId();

function activeProject(state: CanvasStore): ProjectTab {
  return state.projects.find(project => project.id === state.activeProjectId) ?? state.projects[0];
}

function saveAndSet(set: any) {
  set((s: CanvasStore) => {
    const project = activeProject(s);
    const nextState = { sdk: { ...project.sdk }, version: s.version + 1, thumbnailRevision: s.thumbnailRevision + 1 };
    saveWorkspace({ ...s, ...nextState });
    return nextState;
  });
}

function hydrateProjects(): ProjectTab[] {
  if (!savedWorkspace) {
    return [{ id: initialProjectId, sdk }];
  }

  return savedWorkspace.projects.map(project => {
    const projectSdk = createCanvasSDK();
    restoreSDK(projectSdk, project.state);
    return { id: project.id, sdk: projectSdk };
  });
}

function projectsFromWorkspace(workspace: PersistedWorkspace): ProjectTab[] {
  return workspace.projects.map(project => {
    const projectSdk = createCanvasSDK();
    restoreSDK(projectSdk, project.state);
    return { id: project.id, sdk: projectSdk };
  });
}

function saveWorkspace(state: CanvasStore): void {
  if (!state.workspaceReady) return;
  saveWorkspaceToStorage({
    version: 1,
    activeProjectId: state.activeProjectId,
    zoom: state.zoom,
    projects: state.projects.map(project => ({
      id: project.id,
      state: serializeSDK(project.sdk),
    })),
  });
}

function defaultZoomForSize(size: CanvasSize): number {
  if (size >= 128) return 6;
  if (size >= 64) return 10;
  return 16;
}

function clampZoom(zoom: number): number {
  return Math.max(1, Math.min(32, zoom));
}

function clampFps(fps: number): number {
  return Math.max(1, Math.min(24, Math.round(fps)));
}

function setFrameByOffset(sdk: CanvasSDK, offset: number): void {
  const frames = sdk.project.frames;
  if (frames.length <= 0) return;
  const current = sdk.project.currentFrameIndex;
  const next = (current + offset + frames.length) % frames.length;
  sdk.setCurrentFrame(frames[next].id);
}

const initialProjects = hydrateProjects();
const initialSdk = initialProjects.find(project => project.id === initialProjectId)?.sdk ?? initialProjects[0].sdk;

export const useCanvasStore = create<CanvasStore>((set) => ({
  sdk: initialSdk,
  projects: initialProjects,
  activeProjectId: initialProjectId,
  zoom: savedWorkspace?.zoom ?? defaultZoomForSize(initialSdk.project.size),
  version: 0,
  thumbnailRevision: 0,
  workspaceReady: false,
  isPlaying: false,
  fps: 12,

  newProject: (size, name) => {
    const nextSdk = createCanvasSDK(undefined, size);
    if (name?.trim()) {
      nextSdk.project.name = name.trim();
    }
    const id = createProjectId();
    set((s) => {
      const nextState = {
        projects: [...s.projects, { id, sdk: nextSdk }],
        activeProjectId: id,
        sdk: { ...nextSdk },
        zoom: defaultZoomForSize(size),
        isPlaying: false,
        version: s.version + 1,
        thumbnailRevision: s.thumbnailRevision + 1,
      };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  renameProject: (name) => {
    const nextName = name.trim();
    if (!nextName) return;
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.project.name = nextName;
    saveAndSet(set);
  },

  switchProject: (projectId) => {
    set((s) => {
      const project = s.projects.find(p => p.id === projectId);
      if (!project) return s;
      const nextState = { activeProjectId: projectId, sdk: { ...project.sdk }, zoom: defaultZoomForSize(project.sdk.project.size), isPlaying: false, version: s.version + 1, thumbnailRevision: s.thumbnailRevision + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  closeProject: (projectId) => {
    set((s) => {
      if (s.projects.length <= 1) return s;
      const projects = s.projects.filter(project => project.id !== projectId);
      const activeId = s.activeProjectId === projectId ? projects[0].id : s.activeProjectId;
      const project = projects.find(p => p.id === activeId) ?? projects[0];
      const nextState = {
        projects,
        activeProjectId: activeId,
        sdk: { ...project.sdk },
        zoom: defaultZoomForSize(project.sdk.project.size),
        isPlaying: false,
        version: s.version + 1,
        thumbnailRevision: s.thumbnailRevision + 1,
      };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  setZoom: (zoom) => {
    set((s) => {
      const nextState = { zoom: clampZoom(zoom), version: s.version + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  zoomIn: () => {
    set((s) => {
      const nextState = { zoom: clampZoom(s.zoom + 1), version: s.version + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  zoomOut: () => {
    set((s) => {
      const nextState = { zoom: clampZoom(s.zoom - 1), version: s.version + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  resetZoom: () => {
    set((s) => {
      const nextState = { zoom: defaultZoomForSize(s.sdk.project.size), version: s.version + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  togglePlayback: () => {
    set((s) => ({
      isPlaying: s.sdk.project.frames.length > 1 ? !s.isPlaying : false,
      version: s.version + 1,
    }));
  },

  setPlaying: (playing) => {
    set((s) => ({
      isPlaying: playing && s.sdk.project.frames.length > 1,
      version: s.version + 1,
    }));
  },

  setFps: (fps) => {
    set((s) => ({ fps: clampFps(fps), version: s.version + 1 }));
  },

  nextFrame: () => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    setFrameByOffset(sdk, 1);
    set((s) => ({ sdk: { ...sdk }, version: s.version + 1 }));
  },

  previousFrame: () => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    setFrameByOffset(sdk, -1);
    set((s) => ({ sdk: { ...sdk }, version: s.version + 1 }));
  },

  executeCommands: (commands, description) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.execute(commands, description);
    saveAndSet(set);
  },

  executeBatch: (batch) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.executeBatch(batch);
    saveAndSet(set);
  },

  beginTransaction: () => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.beginTransaction();
  },

  executeTransient: (commands) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.executeTransient(commands);
  },

  commitTransaction: (commands, description) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.commitTransaction(commands, description);
    saveAndSet(set);
  },

  undo: () => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.undo();
    saveAndSet(set);
  },

  redo: () => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.redo();
    saveAndSet(set);
  },

  setTool: (tool) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.setTool(tool);
    saveAndSet(set);
  },

  setColor: (color) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.setColor(color);
    saveAndSet(set);
  },

  setActiveLayer: (layerId) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.project.activeLayerId = layerId;
    saveAndSet(set);
  },

  setCurrentFrame: (frameId) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.setCurrentFrame(frameId);
    saveAndSet(set);
  },

  resize: (size) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.resize(size);
    set((s: CanvasStore) => {
      const project = activeProject(s);
      const nextState = { sdk: { ...project.sdk }, zoom: defaultZoomForSize(size), version: s.version + 1, thumbnailRevision: s.thumbnailRevision + 1 };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  skipCommand: (entryId) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.skipCommand(entryId);
    saveAndSet(set);
  },

  toggleCommandSkip: (entryId, commandIndex) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    sdk.toggleCommandSkip(entryId, commandIndex);
    saveAndSet(set);
  },

  importProject: (state) => {
    const nextSdk = createCanvasSDK();
    restoreSDK(nextSdk, state);
    const id = createProjectId();
    set((s) => {
      const nextState = {
        projects: [...s.projects, { id, sdk: nextSdk }],
        activeProjectId: id,
        sdk: { ...nextSdk },
        zoom: defaultZoomForSize(nextSdk.project.size),
        isPlaying: false,
        version: s.version + 1,
        thumbnailRevision: s.thumbnailRevision + 1,
      };
      saveWorkspace({ ...s, ...nextState });
      return nextState;
    });
  },

  hydrateWorkspace: async () => {
    if (useCanvasStore.getState().workspaceReady) return;
    const workspace = await loadWorkspaceFromIndexedDB();
    if (!workspace) {
      set((s) => ({ workspaceReady: true, version: s.version + 1, thumbnailRevision: s.thumbnailRevision + 1 }));
      return;
    }
    const projects = projectsFromWorkspace(workspace);
    if (projects.length === 0) {
      set((s) => ({ workspaceReady: true, version: s.version + 1, thumbnailRevision: s.thumbnailRevision + 1 }));
      return;
    }
    const activeProjectId = projects.some(project => project.id === workspace.activeProjectId)
      ? workspace.activeProjectId
      : projects[0].id;
    const active = projects.find(project => project.id === activeProjectId) ?? projects[0];
    set((s) => ({
      projects,
      activeProjectId,
      sdk: { ...active.sdk },
      zoom: workspace.zoom,
      workspaceReady: true,
      version: s.version + 1,
      thumbnailRevision: s.thumbnailRevision + 1,
    }));
  },

  sendAIPrompt: async (prompt) => {
    const sdk = useCanvasStore.getState().sdk as CanvasSDK;
    const ctx = {
      canvasSize: sdk.project.size,
      layerCount: sdk.project.frames[sdk.project.currentFrameIndex].layers.length,
      frameCount: sdk.project.frames.length,
      paletteSize: sdk.project.palette.length,
    };

    try {
      const response = await sendToAI({ prompt, context: ctx });
      for (const batch of response.batches) {
        sdk.executeBatch(batch);
      }
      saveAndSet(set);
    } catch (err) {
      console.error('AI request failed:', err);
    }
  },
}));
