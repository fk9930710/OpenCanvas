import { useRef, useState } from 'react';
import { useCanvasStore } from '../stores/canvas-store';
import { currentFrame, ensureBackgroundLayer } from '../canvas-core/project';
import type { LayerData } from '../canvas-core/types';

export function LayerPanel() {
  const [panelOpen, setPanelOpen] = useState(true);
  const [draggingLayerId, setDraggingLayerId] = useState<string | null>(null);
  const [dropTargetId, setDropTargetId] = useState<string | null>(null);
  const [editingLayerId, setEditingLayerId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');
  const cancelRenameRef = useRef(false);
  const sdk = useCanvasStore(s => s.sdk);
  const executeCommands = useCanvasStore(s => s.executeCommands);
  const setActiveLayer = useCanvasStore(s => s.setActiveLayer);

  const frame = currentFrame(sdk.project);
  const backgroundLayer = ensureBackgroundLayer(sdk.project);
  const layers = frame.layers;
  const visibleLayers = [...layers].reverse();

  const handleToggle = (layerId: string, visible: boolean) => {
    executeCommands([{ type: 'layer.toggle', layerId, visible: !visible }], 'Toggle layer visibility');
  };

  const handleDelete = (layerId: string) => {
    if (layers.length <= 1) return;
    executeCommands([{ type: 'layer.delete', layerId }], 'Delete layer');
  };

  const handleAdd = () => {
    executeCommands([{ type: 'layer.create' }], 'Create layer');
  };

  const handleMove = (layerId: string, targetIndex: number) => {
    const sourceIndex = layers.findIndex(layer => layer.id === layerId);
    if (sourceIndex === -1 || sourceIndex === targetIndex) return;
    executeCommands([{ type: 'layer.move', layerId, targetIndex }], 'Move layer');
  };

  const handleRename = (layerId: string) => {
    if (cancelRenameRef.current) {
      cancelRenameRef.current = false;
      setEditingLayerId(null);
      setEditingName('');
      return;
    }
    const name = editingName.trim();
    if (name) {
      executeCommands([{ type: 'layer.rename', layerId, name }], 'Rename layer');
    }
    setEditingLayerId(null);
    setEditingName('');
  };

  const startRename = (layerId: string, name: string) => {
    cancelRenameRef.current = false;
    setEditingLayerId(layerId);
    setEditingName(name);
  };

  const renderLayerName = (l: LayerData) => (
    editingLayerId === l.id ? (
      <input
        autoFocus
        value={editingName}
        onClick={e => e.stopPropagation()}
        onChange={e => setEditingName(e.target.value)}
        onBlur={() => handleRename(l.id)}
        onKeyDown={e => {
          if (e.key === 'Enter') {
            handleRename(l.id);
          }
          if (e.key === 'Escape') {
            cancelRenameRef.current = true;
            setEditingLayerId(null);
            setEditingName('');
          }
        }}
        style={{ minWidth: 0, flex: 1, padding: '3px 5px', background: '#111', border: '1px solid #555', borderRadius: 4, color: '#ddd', fontSize: 13 }}
      />
    ) : (
      <span
        onDoubleClick={(e) => { e.stopPropagation(); startRename(l.id, l.name); }}
        style={{ color: '#dedee0', fontSize: 13, flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        title="Double-click to rename"
      >
        {l.name}
      </span>
    )
  );

  return (
    <div className="oc-panel">
      <div className="oc-panel-title">
        <button onClick={() => setPanelOpen(v => !v)} style={{ display: 'flex', alignItems: 'center', gap: 6, background: 'none', border: 'none', color: 'inherit', cursor: 'pointer', padding: 0 }}>
          <span>{panelOpen ? '▾' : '▸'}</span>
          <span>Layers</span>
        </button>
        {panelOpen && <button onClick={handleAdd} className="oc-soft-button" style={{ width: 24, height: 24, borderRadius: 999, fontSize: 16, lineHeight: 1 }}>+</button>}
      </div>
      {!panelOpen ? null : (
      <>
      <div style={{ color: '#777', fontSize: 10, margin: '0 2px 6px' }}>Frame layers</div>
      {visibleLayers.map(l => {
        const layerIndex = layers.findIndex(layer => layer.id === l.id);
        const canMoveUp = layerIndex < layers.length - 1;
        const canMoveDown = layerIndex > 0;
        const canDelete = layers.length > 1;

        return (
        <div
          key={l.id}
          onClick={() => setActiveLayer(l.id)}
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            setDropTargetId(l.id);
          }}
          onDragLeave={() => setDropTargetId(current => current === l.id ? null : current)}
          onDrop={(e) => {
            e.preventDefault();
            const draggedId = draggingLayerId ?? e.dataTransfer.getData('text/plain');
            if (!draggedId || draggedId === l.id) return;
            handleMove(draggedId, layerIndex);
            setDraggingLayerId(null);
            setDropTargetId(null);
          }}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '9px 10px',
            marginBottom: 5,
            cursor: 'pointer',
            background: l.id === sdk.project.activeLayerId ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.035)',
            border: dropTargetId === l.id ? '1px solid #168fff' : '1px solid rgba(255,255,255,0.04)',
            borderRadius: 6,
            opacity: draggingLayerId === l.id ? 0.5 : 1,
          }}
        >
          <span
            draggable={editingLayerId !== l.id}
            onClick={e => e.stopPropagation()}
            onDragStart={(e) => {
              if (editingLayerId === l.id) {
                e.preventDefault();
                return;
              }
              setDraggingLayerId(l.id);
              setDropTargetId(null);
              e.dataTransfer.effectAllowed = 'move';
              e.dataTransfer.setData('text/plain', l.id);
            }}
            onDragEnd={() => {
              setDraggingLayerId(null);
              setDropTargetId(null);
            }}
            style={{ color: '#6c6c70', cursor: editingLayerId === l.id ? 'default' : 'grab', fontSize: 12, lineHeight: 1 }}
            title="Drag to reorder layer"
          >
            ⋮⋮
          </span>
          <button
            onClick={(e) => { e.stopPropagation(); handleToggle(l.id, l.visible); }}
            style={{ background: 'none', border: 'none', cursor: 'pointer', color: l.visible ? '#31a8ff' : '#555', fontSize: 13 }}
          >
            {l.visible ? '◉' : '○'}
          </button>
          {renderLayerName(l)}
          <button
            onClick={(e) => { e.stopPropagation(); handleMove(l.id, layerIndex + 1); }}
            disabled={!canMoveUp}
            style={{ background: 'none', border: 'none', cursor: canMoveUp ? 'pointer' : 'default', color: canMoveUp ? '#8e8e92' : '#333', fontSize: 10, padding: 0 }}
            title="Move layer up"
          >
            ↑
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleMove(l.id, layerIndex - 1); }}
            disabled={!canMoveDown}
            style={{ background: 'none', border: 'none', cursor: canMoveDown ? 'pointer' : 'default', color: canMoveDown ? '#8e8e92' : '#333', fontSize: 10, padding: 0 }}
            title="Move layer down"
          >
            ↓
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); handleDelete(l.id); }}
            disabled={!canDelete}
            style={{ background: 'none', border: 'none', cursor: canDelete ? 'pointer' : 'default', color: canDelete ? '#8e8e92' : '#333', fontSize: 13 }}
            title={canDelete ? 'Delete layer' : 'Keep at least one layer'}
          >
            ✕
          </button>
        </div>
        );
      })}
      <div style={{ color: '#777', fontSize: 10, margin: '8px 2px 6px' }}>Shared background</div>
      <div
        onClick={() => setActiveLayer(backgroundLayer.id)}
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 8,
          padding: '9px 10px',
          cursor: 'pointer',
          background: backgroundLayer.id === sdk.project.activeLayerId ? 'rgba(49,168,255,0.18)' : 'rgba(255,255,255,0.045)',
          border: '1px solid rgba(49,168,255,0.18)',
          borderRadius: 6,
        }}
        title="Shared background layer used by every frame"
      >
        <span style={{ color: '#31a8ff', fontSize: 12, width: 18 }}>BG</span>
        <button
          onClick={(e) => { e.stopPropagation(); handleToggle(backgroundLayer.id, backgroundLayer.visible); }}
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: backgroundLayer.visible ? '#31a8ff' : '#555', fontSize: 13 }}
        >
          {backgroundLayer.visible ? '◉' : '○'}
        </button>
        {renderLayerName(backgroundLayer)}
      </div>
      </>
      )}
    </div>
  );
}
