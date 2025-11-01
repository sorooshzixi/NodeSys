import React, { useCallback } from 'react';
import type { NodeSocket } from '../types/NodeTypes';
import { DataType } from '../types/NodeTypes';
import './Socket.css';

interface SocketProps {
  socket: NodeSocket;
  nodeId: string;
  onMouseDown: (nodeId: string, socketId: string) => void;
  onMouseUp: (nodeId: string, socketId: string) => void;
  onMouseEnter?: (nodeId: string, socketId: string) => void;
  onMouseLeave?: () => void;
  isHovered?: boolean;
}

export const Socket: React.FC<SocketProps> = ({ 
  socket, 
  nodeId, 
  onMouseDown, 
  onMouseUp,
  onMouseEnter,
  onMouseLeave,
  isHovered = false
}) => {
  const isInput = socket.type === 'input';
  
  const getSocketColor = (dataType: string) => {
    switch (dataType) {
      case DataType.STRING:
        return '#4CAF50'; // Green
      case DataType.NUMBER:
        return '#2196F3'; // Blue
      case DataType.BOOLEAN:
        return '#FF9800'; // Orange
      case DataType.ARRAY:
        return '#9C27B0'; // Purple
      case DataType.OBJECT:
        return '#F44336'; // Red
      default:
        return '#757575'; // Grey
    }
  };

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    onMouseDown(nodeId, socket.id);
  }, [nodeId, socket.id, onMouseDown]);

  const handleMouseUp = useCallback((e: React.MouseEvent) => {
    console.log('🖱️ Socket mouseUp:', { nodeId, socketId: socket.id, socketType: socket.type });
    e.preventDefault();
    e.stopPropagation();
    onMouseUp(nodeId, socket.id);
  }, [nodeId, socket.id, onMouseUp]);

  const handleMouseEnterSocket = useCallback(() => {
    onMouseEnter?.(nodeId, socket.id);
  }, [onMouseEnter, nodeId, socket.id]);

  const handleMouseLeaveSocket = useCallback(() => {
    onMouseLeave?.();
  }, [onMouseLeave]);

  const handleMouseOver = useCallback((e: React.MouseEvent) => {
    // Trigger connection on drag over with mouse button held down
    if (e.buttons === 1) {
      handleMouseUp(e);
    }
  }, [handleMouseUp]);

  return (
    <div className={`socket ${isInput ? 'input' : 'output'} ${socket.connected ? 'connected' : ''} ${isHovered ? 'can-connect' : ''}`}>
      <div
        className="socket-connector"
        data-socket-id={socket.id}
        style={{ backgroundColor: getSocketColor(socket.dataType) }}
        onMouseDown={handleMouseDown}
        onMouseUp={handleMouseUp}
        onMouseEnter={handleMouseEnterSocket}
        onMouseLeave={handleMouseLeaveSocket}
        onMouseOver={handleMouseOver}
        title={`${socket.name} (${socket.dataType})`}
      />
      <span className="socket-label">{socket.name}</span>
    </div>
  );
};