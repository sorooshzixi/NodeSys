import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import type {
  NodeBase,
  NodeConnection,
  NodeGraph,
  NodeDefinition,
  Vector2,
  NodeSocket,
  NodeSystemConfig
} from '../types/NodeTypes';
import { DataType } from '../types/NodeTypes';

const normalizeSocketId = (nodeId: string, socketId: string): string => {
  if (socketId.includes('_input_') || socketId.includes('_output_')) {
    return socketId;
  }
  return `${nodeId}_${socketId}`;
};

interface NodeSystemState {
  // Graph state
  graph: NodeGraph;
  
  // System configuration
  config: NodeSystemConfig;
  
  // Registered node types
  nodeDefinitions: Record<string, NodeDefinition>;
  
  // Execution state
  executionQueue: string[];
  isExecuting: boolean;
  executionResults: Record<string, any>;
  
  // Actions
  addNode: (type: string, position: Vector2) => string;
  removeNode: (nodeId: string) => void;
  updateNode: (nodeId: string, updates: Partial<NodeBase>) => void;
  moveNode: (nodeId: string, position: Vector2) => void;
  selectNode: (nodeId: string, multi?: boolean) => void;
  deselectAll: () => void;
  
  connectSockets: (fromNodeId: string, fromSocketId: string, toNodeId: string, toSocketId: string) => boolean;
  disconnectSocket: (connectionId: string) => void;
  
  updateParameter: (nodeId: string, parameterKey: string, value: any) => void;
  
  setViewport: (position: Vector2, zoom: number) => void;
  
  executeGraph: () => Promise<void>;
  executeNode: (nodeId: string) => Promise<any>;
  
  registerNodeType: (definition: NodeDefinition) => void;
  
  loadGraph: (graph: NodeGraph) => void;
  saveGraph: () => NodeGraph;
  
  clearGraph: () => void;
  
  updateConfig: (config: Partial<NodeSystemConfig>) => void;
}

export const useNodeSystem = create<NodeSystemState>()(
  subscribeWithSelector((set, get) => ({
    graph: {
      nodes: {},
      connections: {},
      selectedNodes: [],
      viewport: { position: { x: 0, y: 0 }, zoom: 1 }
    },
    
    config: {
      snapToGrid: false,
      gridSize: 20,
      showGrid: true,
      enableValidation: true,
      executionMode: 'manual'
    },
    
    nodeDefinitions: {},
    executionQueue: [],
    isExecuting: false,
    executionResults: {},
    
    addNode: (type: string, position: Vector2) => {
      const state = get();
      const definition = state.nodeDefinitions[type];
      
      if (!definition) {
        console.error(`Node type "${type}" not found`);
        return '';
      }
      
      const nodeId = uuidv4();
      const inputs: NodeSocket[] = definition.inputs.map((input, index) => ({
        ...input,
        id: `${nodeId}_input_${index}`,
        connected: false,
        value: undefined
      }));
      
      const outputs: NodeSocket[] = definition.outputs.map((output, index) => ({
        ...output,
        id: `${nodeId}_output_${index}`,
        connected: false,
        value: undefined
      }));
      
      const parameters: Record<string, any> = {};
      Object.entries(definition.parameters).forEach(([key, paramDef]) => {
        parameters[key] = paramDef.defaultValue;
      });
      
      const newNode: NodeBase = {
        id: nodeId,
        type,
        title: definition.title,
        // Preserve the exact drop position so new nodes do not snap to a grid
        position,
        size: definition.defaultSize,
        inputs,
        outputs,
        parameters,
        selected: false,
        minimized: false
      };
      
      set(state => ({
        graph: {
          ...state.graph,
          nodes: {
            ...state.graph.nodes,
            [nodeId]: newNode
          }
        }
      }));
      
      return nodeId;
    },
    
    removeNode: (nodeId: string) => {
      set(state => {
        const { [nodeId]: removedNode, ...remainingNodes } = state.graph.nodes;
        
        // Remove all connections to/from this node
        const remainingConnections = Object.fromEntries(
          Object.entries(state.graph.connections).filter(
            ([_, connection]) => 
              connection.fromNodeId !== nodeId && connection.toNodeId !== nodeId
          )
        );
        
        return {
          graph: {
            ...state.graph,
            nodes: remainingNodes,
            connections: remainingConnections,
            selectedNodes: state.graph.selectedNodes.filter(id => id !== nodeId)
          }
        };
      });
    },
    
    updateNode: (nodeId: string, updates: Partial<NodeBase>) => {
      set(state => ({
        graph: {
          ...state.graph,
          nodes: {
            ...state.graph.nodes,
            [nodeId]: {
              ...state.graph.nodes[nodeId],
              ...updates
            }
          }
        }
      }));
    },
    
    moveNode: (nodeId: string, position: Vector2) => {
      set(state => {
        const node = state.graph.nodes[nodeId];
        if (!node) {
          return state;
        }

        if (node.position.x === position.x && node.position.y === position.y) {
          return state;
        }

        return {
          graph: {
            ...state.graph,
            nodes: {
              ...state.graph.nodes,
              [nodeId]: {
                ...node,
                position
              }
            }
          }
        };
      });
    },
    
    selectNode: (nodeId: string, multi = false) => {
      set(state => {
        const selectedNodes = multi 
          ? state.graph.selectedNodes.includes(nodeId)
            ? state.graph.selectedNodes.filter(id => id !== nodeId)
            : [...state.graph.selectedNodes, nodeId]
          : [nodeId];
        
        // Update selected state on nodes
        const updatedNodes = { ...state.graph.nodes };
        Object.keys(updatedNodes).forEach(id => {
          updatedNodes[id] = {
            ...updatedNodes[id],
            selected: selectedNodes.includes(id)
          };
        });
        
        return {
          graph: {
            ...state.graph,
            nodes: updatedNodes,
            selectedNodes
          }
        };
      });
    },
    
    deselectAll: () => {
      set(state => {
        const updatedNodes = { ...state.graph.nodes };
        Object.keys(updatedNodes).forEach(id => {
          updatedNodes[id] = { ...updatedNodes[id], selected: false };
        });
        
        return {
          graph: {
            ...state.graph,
            nodes: updatedNodes,
            selectedNodes: []
          }
        };
      });
    },
    
    connectSockets: (fromNodeId: string, fromSocketId: string, toNodeId: string, toSocketId: string) => {
      const state = get();
      // Debugging: trace connection attempts
      try { console.log('connectSockets called', { fromNodeId, fromSocketId, toNodeId, toSocketId }); } catch (e) {}
      
      // Validation
      const fromNode = state.graph.nodes[fromNodeId];
      const toNode = state.graph.nodes[toNodeId];
      
      if (!fromNode || !toNode) {
        try { console.log('connectSockets: missing node', { fromNodeExists: !!fromNode, toNodeExists: !!toNode }); } catch (e) {}
        return false;
      }
      
      // Prevent self-connections
      if (fromNodeId === toNodeId) {
        try { console.log('connectSockets: rejecting self-connection'); } catch (e) {}
        return false;
      }
      
      const fromSocket = fromNode.outputs.find(s => s.id === fromSocketId);
      const toSocket = toNode.inputs.find(s => s.id === toSocketId);
      
      if (!fromSocket || !toSocket) {
        try { console.log('connectSockets: missing socket', { fromSocket: !!fromSocket, toSocket: !!toSocket }); } catch (e) {}
        return false;
      }
      
      // Check data type compatibility
      if (fromSocket.dataType !== DataType.ANY && 
          toSocket.dataType !== DataType.ANY && 
          fromSocket.dataType !== toSocket.dataType) {
        try { console.log('connectSockets: type mismatch', { fromType: fromSocket.dataType, toType: toSocket.dataType }); } catch (e) {}
        return false;
      }
      
      // Check if connection already exists
      const existingConnection = Object.values(state.graph.connections)
        .find(conn => conn.fromNodeId === fromNodeId && conn.fromSocketId === fromSocketId &&
                     conn.toNodeId === toNodeId && conn.toSocketId === toSocketId);
      
      if (existingConnection) {
        try { console.log('connectSockets: connection already exists'); } catch (e) {}
        return false;
      }
      
      // Check if input socket already has a connection (unless it supports multiple)
      if (!toSocket.multiple) {
        const existingInputConnection = Object.values(state.graph.connections)
          .find(conn => conn.toNodeId === toNodeId && conn.toSocketId === toSocketId);
        
        if (existingInputConnection) {
          try { console.log('connectSockets: input already connected - will disconnect existing', existingInputConnection.id); } catch (e) {}
          // Remove existing connection
          get().disconnectSocket(existingInputConnection.id);
        }
      }
      
      const connectionId = uuidv4();
      const connection: NodeConnection = {
        id: connectionId,
        fromNodeId,
        fromSocketId,
        toNodeId,
        toSocketId
      };
      
      set(state => {
        // Update socket connection status
        const updatedNodes = { ...state.graph.nodes };
        
        // Update from socket
        const updatedFromNode = { ...updatedNodes[fromNodeId] };
        updatedFromNode.outputs = updatedFromNode.outputs.map(socket => 
          socket.id === fromSocketId ? { ...socket, connected: true } : socket
        );
        updatedNodes[fromNodeId] = updatedFromNode;
        
        // Update to socket
        const updatedToNode = { ...updatedNodes[toNodeId] };
        updatedToNode.inputs = updatedToNode.inputs.map(socket => 
          socket.id === toSocketId ? { ...socket, connected: true } : socket
        );
        updatedNodes[toNodeId] = updatedToNode;
        
        return {
          graph: {
            ...state.graph,
            nodes: updatedNodes,
            connections: {
              ...state.graph.connections,
              [connectionId]: connection
            }
          }
        };
      });
      
      // Auto-execute if enabled
      if (state.config.executionMode === 'auto') {
        setTimeout(() => get().executeNode(toNodeId), 0);
      }
      try { console.log('connectSockets: connection created', connectionId); } catch (e) {}
      
      return true;
    },
    
    disconnectSocket: (connectionId: string) => {
      set(state => {
        const connection = state.graph.connections[connectionId];
        if (!connection) return state;
        
        const { [connectionId]: removed, ...remainingConnections } = state.graph.connections;
        
        // Update socket connection status
        const updatedNodes = { ...state.graph.nodes };
        
        // Update from socket
        const fromNode = updatedNodes[connection.fromNodeId];
        if (fromNode) {
          const updatedFromNode = { ...fromNode };
          const hasOtherConnections = Object.values(remainingConnections)
            .some(conn => conn.fromNodeId === connection.fromNodeId && conn.fromSocketId === connection.fromSocketId);
          
          updatedFromNode.outputs = updatedFromNode.outputs.map(socket => 
            socket.id === connection.fromSocketId ? { ...socket, connected: hasOtherConnections } : socket
          );
          updatedNodes[connection.fromNodeId] = updatedFromNode;
        }
        
        // Update to socket
        const toNode = updatedNodes[connection.toNodeId];
        if (toNode) {
          const updatedToNode = { ...toNode };
          updatedToNode.inputs = updatedToNode.inputs.map(socket => 
            socket.id === connection.toSocketId ? { ...socket, connected: false } : socket
          );
          updatedNodes[connection.toNodeId] = updatedToNode;
        }
        
        return {
          graph: {
            ...state.graph,
            nodes: updatedNodes,
            connections: remainingConnections
          }
        };
      });
    },
    
    updateParameter: (nodeId: string, parameterKey: string, value: any) => {
      set(state => ({
        graph: {
          ...state.graph,
          nodes: {
            ...state.graph.nodes,
            [nodeId]: {
              ...state.graph.nodes[nodeId],
              parameters: {
                ...state.graph.nodes[nodeId].parameters,
                [parameterKey]: value
              }
            }
          }
        }
      }));
      
      // Auto-execute if enabled
      const state = get();
      if (state.config.executionMode === 'auto') {
        setTimeout(() => get().executeNode(nodeId), 0);
      }
    },
    
    setViewport: (position: Vector2, zoom: number) => {
      set(state => ({
        graph: {
          ...state.graph,
          viewport: { position, zoom }
        }
      }));
    },
    
    executeGraph: async () => {
  const state = get();
  set({ isExecuting: true, executionResults: {} });
      
      try {
        // Topological sort for execution order
        const nodeOrder = topologicalSort(state.graph);
        
        for (const nodeId of nodeOrder) {
          await get().executeNode(nodeId);
        }
      } finally {
        set({ isExecuting: false });
      }
    },
    
    executeNode: async (nodeId: string) => {
      const state = get();
      const node = state.graph.nodes[nodeId];
      const definition = state.nodeDefinitions[node.type];
      
      if (!definition) return;
      
      const context = {
        getInputValue: (socketId: string) => {
          const fullSocketId = normalizeSocketId(nodeId, socketId);
          const connection = Object.values(state.graph.connections)
            .find(conn => conn.toSocketId === fullSocketId);

          if (!connection) {
            return undefined;
          }

          return state.executionResults[connection.fromSocketId];
        },
        
        setOutputValue: (socketId: string, value: any) => {
          const fullSocketId = normalizeSocketId(nodeId, socketId);
          set(current => ({
            executionResults: {
              ...current.executionResults,
              [fullSocketId]: value
            }
          }));
        },
        
        getParameter: (key: string) => node.parameters[key],
        
        setParameter: (key: string, value: any) => {
          get().updateParameter(nodeId, key, value);
        }
      };
      
      try {
        await definition.execute(context);
      } catch (error) {
        console.error(`Error executing node ${nodeId}:`, error);
      }
    },
    
    registerNodeType: (definition: NodeDefinition) => {
      set(state => ({
        nodeDefinitions: {
          ...state.nodeDefinitions,
          [definition.type]: definition
        }
      }));
    },
    
    loadGraph: (graph: NodeGraph) => {
      set({ graph, executionResults: {} });
    },
    
    saveGraph: () => {
      return get().graph;
    },
    
    clearGraph: () => {
      set({
        graph: {
          nodes: {},
          connections: {},
          selectedNodes: [],
          viewport: { position: { x: 0, y: 0 }, zoom: 1 }
        },
        executionResults: {}
      });
    },
    
    updateConfig: (config: Partial<NodeSystemConfig>) => {
      set(state => ({
        config: { ...state.config, ...config }
      }));
    }
  }))
);

// Helper function for topological sorting
function topologicalSort(graph: NodeGraph): string[] {
  const visited = new Set<string>();
  const visiting = new Set<string>();
  const result: string[] = [];
  
  function visit(nodeId: string) {
    if (visiting.has(nodeId)) {
      // Cycle detected
      return;
    }
    
    if (visited.has(nodeId)) {
      return;
    }
    
    visiting.add(nodeId);
    
    // Visit dependencies first
    const connections = Object.values(graph.connections)
      .filter(conn => conn.toNodeId === nodeId);
    
    for (const connection of connections) {
      visit(connection.fromNodeId);
    }
    
    visiting.delete(nodeId);
    visited.add(nodeId);
    result.push(nodeId);
  }
  
  for (const nodeId of Object.keys(graph.nodes)) {
    visit(nodeId);
  }
  
  return result;
}