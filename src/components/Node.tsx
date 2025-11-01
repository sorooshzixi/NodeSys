import React, { useCallback, useRef, useState } from 'react';
import { useDrag } from '@use-gesture/react';
import { useNodeSystem } from '../store/NodeSystemStore';
import { Socket } from './Socket';
import type { NodeBase } from '../types/NodeTypes';
import './Node.css';

interface NodeProps {
  node: NodeBase;
  onSocketMouseDown: (nodeId: string, socketId: string) => void;
  onSocketMouseUp: (nodeId: string, socketId: string) => void;
  onSocketMouseEnter?: (nodeId: string, socketId: string) => void;
  onSocketMouseLeave?: () => void;
  hoveredSocket?: string | null;
}

export const Node: React.FC<NodeProps> = ({ 
  node, 
  onSocketMouseDown, 
  onSocketMouseUp,
  onSocketMouseEnter,
  onSocketMouseLeave,
  hoveredSocket
}) => {
  const { moveNode, selectNode, updateParameter, removeNode, updateNode, nodeDefinitions, graph } = useNodeSystem();
  const definition = nodeDefinitions[node.type];
  const [isDragging, setIsDragging] = useState(false);
  const startPosRef = useRef<{ x: number; y: number }>(node.position);
  const nodeRef = useRef<HTMLDivElement>(null);

  // Handle node dragging with live updates
  const bind = useDrag(
    ({ movement: [mx, my], first, active, last, event }) => {
      // Prevent dragging if clicking on interactive elements
      const target = event.target as HTMLElement;
      if (target.closest('.socket-connector, .parameter input, .parameter textarea, .parameter select, .parameter-checkbox, .node-controls')) {
        return;
      }
      if (first) {
        selectNode(node.id);
        setIsDragging(true);
        // capture start world position
        startPosRef.current = node.position;
      }

      if (active) {
        // Movement from pointer is in screen pixels; convert to world by dividing by zoom
        const zoom = graph.viewport.zoom || 1;
        const newPosition = {
          x: startPosRef.current.x + mx / zoom,
          y: startPosRef.current.y + my / zoom
        };
        // Live update the node position for immediate feedback
        moveNode(node.id, newPosition);
      }

      if (last) {
        setIsDragging(false);
      }
    },
    {
      filterTaps: true,
      pointer: { capture: true }
    }
  );

  const handleParameterChange = useCallback((key: string, value: any) => {
    updateParameter(node.id, key, value);
  }, [node.id, updateParameter]);

  const handleClick = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    selectNode(node.id, e.ctrlKey || e.metaKey);
  }, [node.id, selectNode]);

  const handleMinimize = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    updateNode(node.id, { minimized: !node.minimized });
  }, [node.id, node.minimized, updateNode]);

  const handleDelete = useCallback((e: React.MouseEvent) => {
    e.stopPropagation();
    removeNode(node.id);
  }, [node.id, removeNode]);

  if (!definition) {
    return (
      <div className="node node-error">
        <div className="node-header">
          <span>Unknown Node: {node.type}</span>
        </div>
      </div>
    );
  }

  const currentPosition = node.position;

  return (
    <div
      ref={nodeRef}
      className={`node ${node.selected ? 'selected' : ''} ${node.minimized ? 'minimized' : ''} ${isDragging ? 'dragging' : ''}`}
      data-node-id={node.id}
      style={{
        left: currentPosition.x,
        top: currentPosition.y,
        width: node.size.width,
        minHeight: node.size.height,
      }}
      onClick={handleClick}
      {...bind()}
    >
      {/* Node Header */}
      <div className="node-header">
        <span className="node-title">{node.title}</span>
        <div className="node-controls">
          <button 
            className="node-minimize"
            onClick={handleMinimize}
            title={node.minimized ? 'Expand' : 'Minimize'}
          >
            {node.minimized ? '□' : '−'}
          </button>
          <button 
            className="node-delete"
            onClick={handleDelete}
            title="Delete Node"
          >
            ×
          </button>
        </div>
      </div>

      {!node.minimized && (
        <div className="node-content">
          {/* Input Sockets */}
          {node.inputs.length > 0 && (
            <div className="node-sockets inputs">
              {node.inputs.map((socket) => (
                <Socket
                  key={socket.id}
                  socket={socket}
                  nodeId={node.id}
                  onMouseDown={onSocketMouseDown}
                  onMouseUp={onSocketMouseUp}
                  onMouseEnter={onSocketMouseEnter}
                  onMouseLeave={onSocketMouseLeave}
                  isHovered={hoveredSocket === socket.id}
                />
              ))}
            </div>
          )}

          {/* Parameters */}
          {Object.keys(node.parameters).length > 0 && (
            <div className="node-parameters">
              {Object.entries(definition.parameters).map(([key, paramDef]) => (
                <div key={key} className="parameter">
                  <label className="parameter-label">{key}</label>
                  {paramDef.type === 'string' && (
                    <input
                      type="text"
                      value={node.parameters[key] || ''}
                      onChange={(e) => handleParameterChange(key, e.target.value)}
                      className="parameter-input"
                    />
                  )}
                  {paramDef.type === 'multiline' && (
                    <textarea
                      value={node.parameters[key] || ''}
                      onChange={(e) => handleParameterChange(key, e.target.value)}
                      className="parameter-textarea"
                      rows={3}
                    />
                  )}
                  {paramDef.type === 'number' && (
                    <input
                      type="number"
                      value={node.parameters[key] || paramDef.defaultValue}
                      onChange={(e) => handleParameterChange(key, parseFloat(e.target.value))}
                      min={paramDef.min}
                      max={paramDef.max}
                      step={paramDef.step}
                      className="parameter-input"
                    />
                  )}
                  {paramDef.type === 'boolean' && (
                    <input
                      type="checkbox"
                      checked={node.parameters[key] || false}
                      onChange={(e) => handleParameterChange(key, e.target.checked)}
                      className="parameter-checkbox"
                    />
                  )}
                  {paramDef.type === 'select' && (
                    <select
                      value={node.parameters[key] || paramDef.defaultValue}
                      onChange={(e) => handleParameterChange(key, e.target.value)}
                      className="parameter-select"
                    >
                      {paramDef.options?.map(option => (
                        <option key={option} value={option}>{option}</option>
                      ))}
                    </select>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Output Sockets */}
          {node.outputs.length > 0 && (
            <div className="node-sockets outputs">
              {node.outputs.map((socket) => (
                <Socket
                  key={socket.id}
                  socket={socket}
                  nodeId={node.id}
                  onMouseDown={onSocketMouseDown}
                  onMouseUp={onSocketMouseUp}
                  onMouseEnter={onSocketMouseEnter}
                  onMouseLeave={onSocketMouseLeave}
                  isHovered={hoveredSocket === socket.id}
                />
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};