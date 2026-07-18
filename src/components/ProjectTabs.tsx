import { useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';

export function ProjectTabs() {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const projects = useCanvasStore(s => s.projects);
  const activeProjectId = useCanvasStore(s => s.activeProjectId);
  const switchProject = useCanvasStore(s => s.switchProject);
  const closeProject = useCanvasStore(s => s.closeProject);
  const renameProject = useCanvasStore(s => s.renameProject);

  const commitRename = (projectId: string) => {
    switchProject(projectId);
    renameProject(editingName);
    setEditingId(null);
    setEditingName('');
  };

  return (
    <div style={{
      display: 'flex',
      alignItems: 'center',
      gap: 0,
      flex: 1,
      minWidth: 0,
      background: 'transparent',
      overflowX: 'auto',
    }}>
      <div style={{ display: 'flex', alignItems: 'stretch', gap: 0, flex: 1, minWidth: 0 }}>
        {projects.map(project => {
          const active = project.id === activeProjectId;
          return (
            <button
              key={project.id}
              onClick={() => switchProject(project.id)}
              onDoubleClick={() => {
                switchProject(project.id);
                setEditingId(project.id);
                setEditingName(project.sdk.project.name);
              }}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                maxWidth: 220,
                padding: '0 18px',
                background: active ? 'rgba(255,255,255,0.04)' : 'transparent',
                color: active ? '#fff' : '#aaa',
                border: 'none',
                borderRight: '1px solid rgba(255,255,255,0.07)',
                borderLeft: active ? '1px solid rgba(255,255,255,0.08)' : 'none',
                borderRadius: 0,
                cursor: 'pointer',
                fontSize: 14,
                height: 54,
              }}
              title={`${project.sdk.project.name} (${project.sdk.project.size}x${project.sdk.project.size})`}
            >
              {editingId === project.id ? (
                <input
                  autoFocus
                  value={editingName}
                  onClick={e => e.stopPropagation()}
                  onDoubleClick={e => e.stopPropagation()}
                  onChange={e => setEditingName(e.target.value)}
                  onBlur={() => commitRename(project.id)}
                  onKeyDown={e => {
                    if (e.key === 'Enter') commitRename(project.id);
                    if (e.key === 'Escape') {
                      setEditingId(null);
                      setEditingName('');
                    }
                  }}
                  style={{ width: 140, background: '#111', border: '1px solid #555', borderRadius: 5, color: '#ddd', fontSize: 13, padding: '4px 6px' }}
                />
              ) : (
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {project.sdk.project.name}
                </span>
              )}
              <span style={{ width: 8, height: 8, borderRadius: 999, background: active ? '#8b8b8e' : '#4f4f52' }} />
              {projects.length > 1 && (
                <span
                  onClick={(e) => { e.stopPropagation(); closeProject(project.id); }}
                  style={{ color: '#777', paddingLeft: 2, fontSize: 13 }}
                  title="Close project"
                >
                  x
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
