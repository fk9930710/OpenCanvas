import { useEffect, useRef } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import type { CommandBatch } from '../command-api/types';

export function useCommandServer() {
  const executeBatch = useCanvasStore(s => s.executeBatch);
  const newProject = useCanvasStore(s => s.newProject);
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource('http://localhost:1972/api/events');
    esRef.current = es;

    es.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.type === 'connected') return;

        if (data.type === 'newProject') {
          newProject(data.size ?? 32, data.name);
          return;
        }

        if (data.commands) {
          const batch: CommandBatch = {
            id: data.id ?? `agent_${Date.now()}`,
            commands: data.commands,
            description: data.description ?? 'Agent command',
            timestamp: data.timestamp ?? Date.now(),
          };
          executeBatch(batch);
        }
      } catch {
        // ignore parse errors
      }
    };

    es.onerror = () => {
      console.warn('[useCommandServer] SSE connection error, will retry...');
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [executeBatch, newProject]);
}
