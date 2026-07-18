import type { Command } from '../command-api/types';
import type { Project } from './project';
import type { Selection } from './types';

export interface HistorySnapshot {
  project: Project;
  selection: Selection;
}

export interface HistoryEntry {
  id: string;
  commands: Command[];
  description: string;
  timestamp: number;
  skipped: boolean;
  before?: HistorySnapshot;
  after?: HistorySnapshot;
}

let entryIdCounter = 0;

function createEntryId(): string {
  return `entry_${++entryIdCounter}`;
}

export interface History {
  entries: HistoryEntry[];
  cursor: number;
}

export function createHistory(): History {
  return {
    entries: [],
    cursor: -1,
  };
}

export function pushEntry(
  history: History,
  commands: Command[],
  description: string,
  before?: HistorySnapshot,
  after?: HistorySnapshot
): HistoryEntry {
  const entry: HistoryEntry = {
    id: createEntryId(),
    commands,
    description,
    timestamp: Date.now(),
    skipped: false,
    before,
    after,
  };

  history.entries.splice(history.cursor + 1);
  history.entries.push(entry);
  history.cursor = history.entries.length - 1;

  return entry;
}

export function undo(history: History): HistoryEntry | null {
  if (history.cursor < 0) return null;
  const entry = history.entries[history.cursor];
  history.cursor--;
  return entry;
}

export function redo(history: History): HistoryEntry | null {
  if (history.cursor >= history.entries.length - 1) return null;
  history.cursor++;
  return history.entries[history.cursor];
}

export function canUndo(history: History): boolean {
  return history.cursor >= 0;
}

export function canRedo(history: History): boolean {
  return history.cursor < history.entries.length - 1;
}

export function toggleSkip(history: History, entryId: string): HistoryEntry | undefined {
  const entry = history.entries.find(e => e.id === entryId);
  if (entry) {
    entry.skipped = !entry.skipped;
  }
  return entry;
}

export function toggleCommandSkip(history: History, entryId: string, commandIndex: number): Command | undefined {
  const entry = history.entries.find(e => e.id === entryId);
  if (entry && commandIndex >= 0 && commandIndex < entry.commands.length) {
    const cmd = entry.commands[commandIndex];
    (cmd as any).skip = !((cmd as any).skip ?? false);
    return cmd;
  }
  return undefined;
}
