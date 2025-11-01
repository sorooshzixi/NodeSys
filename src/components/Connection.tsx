import React, { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import type { NodeConnection, NodeBase, Vector2 } from '../types/NodeTypes';
import './Connection.css';

interface ConnectionProps {
  connection: NodeConnection;
  nodes: Record<string, NodeBase>;
  endPosition?: Vector2;
  isTemporary?: boolean;
}

export const Connection: React.FC<ConnectionProps> = ({ 
  connection, 
  nodes,
  endPosition,
  isTemporary = false
}) => {
  const fromNode = nodes[connection.fromNodeId];
  const toNode = nodes[connection.toNodeId];

  if (!fromNode || (!toNode && !isTemporary)) {
    return null;
  }

  const [socketPositions, setSocketPositions] = useState<{ start: Vector2; end: Vector2 }>({
    start: { x: 0, y: 0 },
    end: { x: 0, y: 0 }
  });

  // Direct socket positioning - genius level terse code
  const getSocketPosition = (socketId: string): Vector2 => {
    const el = document.querySelector(`[data-socket-id="${socketId}"]`) as HTMLElement;
    if (!el) return { x: 0, y: 0 };
    
    const canvas = document.querySelector('.node-canvas') as HTMLElement;
    if (!canvas) return { x: 0, y: 0 };
    
    const socketRect = el.getBoundingClientRect();
    const canvasRect = canvas.getBoundingClientRect();
    
    return {
      x: socketRect.left - canvasRect.left + socketRect.width / 2,
      y: socketRect.top - canvasRect.top + socketRect.height / 2
    };
  };

  const measureSocketPositions = useCallback(() => {
    const start = getSocketPosition(connection.fromSocketId);
    const end = isTemporary
      ? (endPosition ?? start)
      : toNode
        ? getSocketPosition(connection.toSocketId)
        : start;

    setSocketPositions(prev => {
      if (
        Math.abs(prev.start.x - start.x) < 0.5 &&
        Math.abs(prev.start.y - start.y) < 0.5 &&
        Math.abs(prev.end.x - end.x) < 0.5 &&
        Math.abs(prev.end.y - end.y) < 0.5
      ) {
        return prev;
      }
      return { start, end };
    });
  }, [connection.fromSocketId, connection.toSocketId, endPosition, isTemporary, toNode]);

  useLayoutEffect(() => {
    measureSocketPositions();
  });

  useEffect(() => {
    const handleResize = () => measureSocketPositions();
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [measureSocketPositions]);

  const startPos = socketPositions.start;
  const endPos = isTemporary && endPosition ? endPosition : socketPositions.end;

  // Create smooth bezier curve with better control points
  const dx = endPos.x - startPos.x;
  const controlDistance = Math.max(Math.abs(dx) * 0.5, 50);
  const controlPoint1 = { x: startPos.x + controlDistance, y: startPos.y };
  const controlPoint2 = { x: endPos.x - controlDistance, y: endPos.y };

  const pathData = `M ${startPos.x} ${startPos.y} C ${controlPoint1.x} ${controlPoint1.y}, ${controlPoint2.x} ${controlPoint2.y}, ${endPos.x} ${endPos.y}`;

  // Get socket data type for coloring
  const fromSocket = fromNode?.outputs.find(s => s.id === connection.fromSocketId);
  const socketColor = fromSocket ? getSocketColor(fromSocket.dataType) : '#555';

  return (
    <g className={`connection ${isTemporary ? 'temporary' : ''}`}>
      {/* Shadow for depth */}
      <path
        d={pathData}
        fill="none"
        stroke="rgba(0,0,0,0.3)"
        strokeWidth="4"
        transform="translate(1, 1)"
      />
      {/* Main connection line */}
      <path
        d={pathData}
        fill="none"
        stroke={isTemporary ? '#888' : socketColor}
        strokeWidth="2"
        strokeDasharray={isTemporary ? '5,5' : 'none'}
        opacity={isTemporary ? 0.7 : 1}
      />
      {/* Connection points */}
      <circle cx={startPos.x} cy={startPos.y} r="3" fill={socketColor} stroke="#333" strokeWidth="1" />
      {!isTemporary && <circle cx={endPos.x} cy={endPos.y} r="3" fill={socketColor} stroke="#333" strokeWidth="1" />}
    </g>
  );

  // Helper function for socket colors
  function getSocketColor(dataType: string): string {
    switch (dataType) {
      case 'string': return '#4CAF50';
      case 'number': return '#2196F3';
      case 'boolean': return '#FF9800';
      case 'array': return '#9C27B0';
      case 'object': return '#F44336';
      default: return '#757575';
    }
  }
};