import React, { useRef, useEffect, useCallback, useState } from 'react';
import { useDrag } from '@use-gesture/react';
import { useNodeSystem } from '../store/NodeSystemStore';
import { Node } from './Node';
import { Connection } from './Connection';
import { NodePalette } from './NodePalette';
import { OutputPanel } from './OutputPanel';
import type { Vector2 } from '../types/NodeTypes';
import './NodeEditor.css';

interface NodeEditorProps {
  className?: string;
}

export const NodeEditor: React.FC<NodeEditorProps> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLDivElement>(null);
  const [isPanning, setIsPanning] = useState(false);
  const [isConnecting, setIsConnecting] = useState(false);
  const [connectionStart, setConnectionStart] = useState<{
    nodeId: string;
    socketId: string;
    position: Vector2;
  } | null>(null);
  const [mousePosition, setMousePosition] = useState<Vector2>({ x: 0, y: 0 });
  const [hoveredSocket, setHoveredSocket] = useState<string | null>(null);

  const {
    graph,
    config,
    addNode,
    deselectAll,
    setViewport,
    connectSockets,
    nodeDefinitions
  } = useNodeSystem();

  // Handle canvas panning
  const panStartRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });
  const bind = useDrag(
    ({ movement: [mx, my], first, last, event, target }) => {
      // Only pan if clicking directly on canvas background or grid
      const targetElement = (target || event.target) as HTMLElement;
      const isCanvasBackground = targetElement?.classList.contains('node-canvas') || 
                                targetElement?.classList.contains('grid-background');
      
      if (!isCanvasBackground) {
        return;
      }

      if (first) {
        setIsPanning(true);
        panStartRef.current = { x: graph.viewport.position.x, y: graph.viewport.position.y };
      }

      // Movement is in screen pixels; convert to world space by dividing by zoom
      const zoom = graph.viewport.zoom || 1;
      const newPosition = {
        x: panStartRef.current.x + mx / zoom,
        y: panStartRef.current.y + my / zoom
      };
      setViewport(newPosition, graph.viewport.zoom);

      if (last) {
        setIsPanning(false);
      }
    },
    {
      filterTaps: true,
      pointer: { capture: true }
    }
  );

  // Wheel zoom handler (centered on cursor)
  const handleWheel = useCallback((e: React.WheelEvent) => {
    // Prevent the page from scrolling
    e.preventDefault();
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    const mouseY = e.clientY - rect.top;

    const oldZoom = graph.viewport.zoom || 1;
    // good base factor: each wheel step ~1.1x; use exponential for smoothness
    const factor = Math.exp(-e.deltaY * 0.0015);
    const newZoom = Math.max(0.2, Math.min(3, oldZoom * factor));

    // adjust pan so the point under cursor stays fixed
    const tx = graph.viewport.position.x;
    const ty = graph.viewport.position.y;
    const newTx = tx + mouseX * (1 / newZoom - 1 / oldZoom);
    const newTy = ty + mouseY * (1 / newZoom - 1 / oldZoom);

    setViewport({ x: newTx, y: newTy }, newZoom);
  }, [graph.viewport, setViewport]);

  // Socket hover handlers for visual feedback
  const handleSocketMouseEnter = useCallback((nodeId: string, socketId: string) => {
    if (isConnecting && connectionStart) {
      const node = graph.nodes[nodeId];
      const socket = [...node.inputs, ...node.outputs].find(s => s.id === socketId);
      
      // Only highlight compatible input sockets
      if (socket?.type === 'input' && nodeId !== connectionStart.nodeId) {
        const sourceNode = graph.nodes[connectionStart.nodeId];
        const sourceSocket = sourceNode.outputs.find(s => s.id === connectionStart.socketId);
        
        // Check data type compatibility
        if (sourceSocket && (sourceSocket.dataType === socket.dataType || 
                           sourceSocket.dataType === 'any' || socket.dataType === 'any')) {
          setHoveredSocket(socketId);
        }
      }
    }
  }, [isConnecting, connectionStart, graph.nodes]);

  // Handle mouse events
  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setMousePosition({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top
      });
    }
    
    // During connection, check for socket hover
    if (isConnecting && connectionStart) {
      const elementUnderMouse = document.elementFromPoint(e.clientX, e.clientY);
      const socketConnector = elementUnderMouse?.closest('.socket-connector') as HTMLElement;
      
      if (socketConnector) {
        const socketId = socketConnector.getAttribute('data-socket-id');
        const socketDiv = socketConnector.closest('.socket');
        const nodeDiv = socketConnector.closest('.node') as HTMLElement;
        const nodeId = nodeDiv?.getAttribute('data-node-id');
        
        if (socketId && nodeId && socketDiv?.classList.contains('input')) {
          handleSocketMouseEnter(nodeId, socketId);
        }
      } else {
        setHoveredSocket(null);
      }
    }
  }, [isConnecting, connectionStart, handleSocketMouseEnter]);

  const handleCanvasClick = useCallback((e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      deselectAll();
      
      if (isConnecting) {
        setIsConnecting(false);
        setConnectionStart(null);
      }
    }
  }, [deselectAll, isConnecting]);

  const handleCanvasDoubleClick = useCallback((e: React.MouseEvent) => {
    if (e.target === canvasRef.current) {
      // Add a default node on double-click
      const rect = canvasRef.current.getBoundingClientRect();
      const position = {
        x: (e.clientX - rect.left - graph.viewport.position.x) / graph.viewport.zoom,
        y: (e.clientY - rect.top - graph.viewport.position.y) / graph.viewport.zoom
      };
      
      // Add the first available node type
      const firstNodeType = Object.keys(nodeDefinitions)[0];
      if (firstNodeType) {
        addNode(firstNodeType, position);
      }
    }
  }, [addNode, graph.viewport, nodeDefinitions]);

  // Socket connection handlers
  const handleSocketMouseDown = useCallback((nodeId: string, socketId: string) => {
    const node = graph.nodes[nodeId];
    const socket = [...node.inputs, ...node.outputs].find(s => s.id === socketId);
    
    if (socket?.type === 'output') {
      const el = document.querySelector(`[data-socket-id="${socketId}"]`) as HTMLElement;
      const canvas = canvasRef.current;
      if (!el || !canvas) return;
      
      const socketRect = el.getBoundingClientRect();
      const canvasRect = canvas.getBoundingClientRect();
      const position = {
        x: socketRect.left - canvasRect.left + socketRect.width / 2,
        y: socketRect.top - canvasRect.top + socketRect.height / 2
      };
      
      setIsConnecting(true);
      setConnectionStart({ nodeId, socketId, position });
      setHoveredSocket(null);
    }
  }, [graph.nodes]);

  const handleSocketMouseUp = useCallback((nodeId: string, socketId: string) => {
    console.log('🔌 handleSocketMouseUp called (raw):', { nodeId, socketId, isConnecting, connectionStart, hoveredSocket });

    if (!isConnecting || !connectionStart) {
      console.log('⚠️ No connection in progress or no connection start');
      setIsConnecting(false);
      setConnectionStart(null);
      setHoveredSocket(null);
      return;
    }

    // Prefer the hovered socket (tracked during drag) as the true target if available
    let finalNodeId = nodeId;
    let finalSocketId = socketId;

    if (hoveredSocket) {
      try {
        const hoveredEl = document.querySelector(`[data-socket-id="${hoveredSocket}"]`) as HTMLElement;
        const hoveredNodeEl = hoveredEl?.closest('.node') as HTMLElement;
        const hoveredNodeId = hoveredNodeEl?.getAttribute('data-node-id');
        if (hoveredNodeId) {
          finalNodeId = hoveredNodeId;
          finalSocketId = hoveredSocket;
          console.log('ℹ️ Using hovered socket as target', { finalNodeId, finalSocketId });
        }
      } catch (e) {
        // ignore
      }
    }

    const targetNode = graph.nodes[finalNodeId];
    const targetSocket = targetNode && [...targetNode.inputs, ...targetNode.outputs].find(s => s.id === finalSocketId);

    console.log('🎯 Target socket resolved:', { targetNode: !!targetNode, targetSocket, socketType: targetSocket?.type });

    // Only connect to input sockets and to a different node than source
    if (targetSocket?.type === 'input' && finalNodeId !== connectionStart.nodeId) {
      console.log('✅ Attempting connection:', {
        from: `${connectionStart.nodeId}.${connectionStart.socketId}`,
        to: `${finalNodeId}.${finalSocketId}`
      });

      const success = connectSockets(
        connectionStart.nodeId,
        connectionStart.socketId,
        finalNodeId,
        finalSocketId
      );

      console.log('🔗 Connection result:', success);
      if (!success) console.warn('❌ Connection failed - incompatible socket types or invalid connection');
    } else {
      console.log('⚠️ Invalid target (post-resolution):', {
        isInput: targetSocket?.type === 'input',
        differentNode: finalNodeId !== connectionStart.nodeId
      });
    }

    // Clear connection state
    setIsConnecting(false);
    setConnectionStart(null);
    setHoveredSocket(null);
  }, [isConnecting, connectionStart, connectSockets, graph.nodes, hoveredSocket]);

  const handleSocketMouseLeave = useCallback(() => {
    setHoveredSocket(null);
  }, []);

  // Global mouse up handler to cancel connections
  useEffect(() => {
    const handleGlobalMouseUp = (e: MouseEvent) => {
      if (isConnecting) {
        // Only cancel if not on a socket - let socket handlers do their job
        const target = e.target as HTMLElement;
        const socketConnector = target.closest('.socket-connector');
        
        if (!socketConnector) {
          // Cancel connection if clicking outside sockets
          setTimeout(() => {
            // Cancel connection if we're still connecting
            setIsConnecting(false);
            setConnectionStart(null);
            setHoveredSocket(null);
          }, 10); // Small delay to let socket handlers fire first
        }
      }
    };

    const handleEscapeKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isConnecting) {
        setIsConnecting(false);
        setConnectionStart(null);
      }
    };

    window.addEventListener('mouseup', handleGlobalMouseUp);
    window.addEventListener('keydown', handleEscapeKey);

    return () => {
      window.removeEventListener('mouseup', handleGlobalMouseUp);
      window.removeEventListener('keydown', handleEscapeKey);
    };
  }, [isConnecting]);  // Import removeNode from store
  const { removeNode } = useNodeSystem();

  // Keyboard shortcuts
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.key === 'Delete' || e.key === 'Backspace') && graph.selectedNodes.length > 0) {
        // Prevent default behavior when deleting nodes
        e.preventDefault();
        graph.selectedNodes.forEach(nodeId => {
          removeNode(nodeId);
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [graph.selectedNodes, removeNode]);

  return (
    <div className={`node-editor ${className}`}>
      <NodePalette />
      
      <div 
        ref={canvasRef}
        className="node-canvas"
        {...bind()}
        onClick={handleCanvasClick}
        onDoubleClick={handleCanvasDoubleClick}
        onMouseMove={handleMouseMove}
        onWheel={handleWheel}
        style={{
          cursor: isPanning ? 'grabbing' : 'grab'
        }}
      >
        {/* Grid background */}
        {config.showGrid && (
          <div 
            className="grid-background"
            style={{
              backgroundSize: `${config.gridSize * graph.viewport.zoom}px ${config.gridSize * graph.viewport.zoom}px`,
              backgroundPosition: `${graph.viewport.position.x}px ${graph.viewport.position.y}px`
            }}
          />
        )}
        
        {/* Nodes */}
        <div 
          className="nodes-container"
          style={{
            transform: `translate(${graph.viewport.position.x}px, ${graph.viewport.position.y}px) scale(${graph.viewport.zoom})`
          }}
        >
          {Object.values(graph.nodes).map(node => (
            <Node
              key={node.id}
              node={node}
              onSocketMouseDown={handleSocketMouseDown}
              onSocketMouseUp={handleSocketMouseUp}
              onSocketMouseEnter={handleSocketMouseEnter}
              onSocketMouseLeave={handleSocketMouseLeave}
              hoveredSocket={hoveredSocket}
            />
          ))}
        </div>
        
        {/* Connections */}
        <svg className="connections-svg">
          {Object.values(graph.connections).map(connection => (
            <Connection
              key={connection.id}
              connection={connection}
              nodes={graph.nodes}
            />
          ))}
          
          {/* Active connection being drawn */}
          {isConnecting && connectionStart && (
            <Connection
              connection={{
                id: 'temp',
                fromNodeId: connectionStart.nodeId,
                fromSocketId: connectionStart.socketId,
                toNodeId: '',
                toSocketId: ''
              }}
              nodes={graph.nodes}
              endPosition={mousePosition}
              isTemporary
            />
          )}
        </svg>
      </div>
      
      <OutputPanel />
    </div>
  );
};