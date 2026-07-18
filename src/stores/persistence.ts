import type { CanvasSDK } from '../canvas-sdk';
import type { HistoryEntry } from '../canvas-core/history';
import { ensureBackgroundLayer } from '../canvas-core/project';
import type { Selection, ToolType, RGBA, FrameData, CanvasSize, LayerData } from '../canvas-core/types';

const STORAGE_KEY = 'opencanvas_state';
const WORKSPACE_STORAGE_KEY = 'opencanvas_workspace';
const DB_NAME = 'opencanvas';
const DB_VERSION = 1;
const DB_STORE = 'workspace';
const DB_WORKSPACE_KEY = 'current';

export interface PersistedProject {
  name: string;
  size: CanvasSize;
  frames: FrameData[];
  currentFrameIndex: number;
  palette: RGBA[];
  paletteSize: number;
  activeLayerId: string | null;
  backgroundLayer?: LayerData;
}

export interface PersistedState {
  project: PersistedProject;
  history: {
    entries: HistoryEntry[];
    cursor: number;
  };
  selection: Selection;
  activeTool: ToolType;
  selectedColor: RGBA;
}

export interface PersistedWorkspaceProject {
  id: string;
  state: PersistedState;
}

export interface PersistedWorkspace {
  version: 1;
  activeProjectId: string;
  zoom: number;
  projects: PersistedWorkspaceProject[];
}

function compactHistoryEntry(entry: HistoryEntry): HistoryEntry {
  return {
    id: entry.id,
    commands: entry.commands,
    description: entry.description,
    timestamp: entry.timestamp,
    skipped: entry.skipped,
  };
}

function stripHistory(state: PersistedState): PersistedState {
  return {
    ...state,
    history: {
      entries: [],
      cursor: -1,
    },
  };
}

export function serializeSDK(sdk: CanvasSDK): PersistedState {
  return {
    project: {
      name: sdk.project.name,
      size: sdk.project.size,
      frames: sdk.project.frames,
      currentFrameIndex: sdk.project.currentFrameIndex,
      palette: sdk.project.palette,
      paletteSize: sdk.project.paletteSize,
      activeLayerId: sdk.project.activeLayerId,
      backgroundLayer: ensureBackgroundLayer(sdk.project),
    },
    history: {
      entries: sdk.history.entries.map(compactHistoryEntry),
      cursor: sdk.history.cursor,
    },
    selection: sdk.selection,
    activeTool: sdk.activeTool,
    selectedColor: sdk.selectedColor,
  };
}

export function saveToStorage(sdk: CanvasSDK): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(serializeSDK(sdk)));
  } catch (e) {
    console.warn('[persistence] save failed:', e);
  }
}

function openWorkspaceDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(DB_STORE)) {
        db.createObjectStore(DB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function saveWorkspaceToIndexedDB(workspace: PersistedWorkspace): Promise<void> {
  const db = await openWorkspaceDB();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readwrite');
    tx.objectStore(DB_STORE).put(workspace, DB_WORKSPACE_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  db.close();
}

export async function loadWorkspaceFromIndexedDB(): Promise<PersistedWorkspace | null> {
  const db = await openWorkspaceDB();
  const workspace = await new Promise<PersistedWorkspace | null>((resolve, reject) => {
    const tx = db.transaction(DB_STORE, 'readonly');
    const request = tx.objectStore(DB_STORE).get(DB_WORKSPACE_KEY);
    request.onsuccess = () => resolve((request.result as PersistedWorkspace | undefined) ?? null);
    request.onerror = () => reject(request.error);
  });
  db.close();
  if (!workspace?.projects?.length) return null;
  return workspace;
}

export function saveWorkspaceToStorage(workspace: PersistedWorkspace): void {
  void saveWorkspaceToIndexedDB(workspace).catch(e => {
    console.warn('[persistence] indexeddb workspace save failed:', e);
  });

  try {
    localStorage.removeItem(WORKSPACE_STORAGE_KEY);
    const active = workspace.projects.find(project => project.id === workspace.activeProjectId) ?? workspace.projects[0];
    if (active) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(stripHistory(active.state)));
    }
  } catch (e) {
    console.warn('[persistence] localStorage active project save failed:', e);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (fallbackError) {
      console.warn('[persistence] localStorage cleanup failed:', fallbackError);
    }
  }
}

export function loadFromStorage(): PersistedState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as PersistedState;
  } catch (e) {
    console.warn('[persistence] load failed:', e);
    return null;
  }
}

export function loadWorkspaceFromStorage(): PersistedWorkspace | null {
  try {
    const raw = localStorage.getItem(WORKSPACE_STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw) as PersistedWorkspace;
    if (!data.projects?.length) return null;
    return data;
  } catch (e) {
    console.warn('[persistence] workspace load failed:', e);
    return null;
  }
}

export function restoreSDK(sdk: CanvasSDK, state: PersistedState): void {
  sdk.project.name = state.project.name;
  sdk.project.size = state.project.size;
  sdk.project.frames = state.project.frames;
  sdk.project.currentFrameIndex = state.project.currentFrameIndex;
  sdk.project.palette = state.project.palette;
  sdk.project.paletteSize = state.project.paletteSize;
  sdk.project.activeLayerId = state.project.activeLayerId;
  sdk.project.backgroundLayer = state.project.backgroundLayer ?? ensureBackgroundLayer(sdk.project);

  sdk.history.entries = state.history?.entries ?? [];
  sdk.history.cursor = state.history?.cursor ?? -1;

  sdk.selection.x = state.selection.x;
  sdk.selection.y = state.selection.y;
  sdk.selection.width = state.selection.width;
  sdk.selection.height = state.selection.height;
  sdk.selection.active = state.selection.active;

  sdk.activeTool = state.activeTool;
  sdk.selectedColor = state.selectedColor;
}

export function clearStorage(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(WORKSPACE_STORAGE_KEY);
  void openWorkspaceDB()
    .then(db => new Promise<void>((resolve, reject) => {
      const tx = db.transaction(DB_STORE, 'readwrite');
      tx.objectStore(DB_STORE).delete(DB_WORKSPACE_KEY);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error);
      };
    }))
    .catch(e => console.warn('[persistence] indexeddb clear failed:', e));
}
