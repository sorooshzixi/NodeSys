/**
 * Core types for the Node System
 * Designed to be extensible and type-safe
 */

export interface Vector2 {
  x: number;
  y: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface NodeSocket {
  id: string;
  name: string;
  type: SocketType;
  dataType: DataType;
  value?: any;
  connected: boolean;
  multiple?: boolean; // Can connect to multiple sockets
}

export interface NodeConnection {
  id: string;
  fromNodeId: string;
  fromSocketId: string;
  toNodeId: string;
  toSocketId: string;
}

export interface NodeBase {
  id: string;
  type: string;
  title: string;
  position: Vector2;
  size: Size;
  inputs: NodeSocket[];
  outputs: NodeSocket[];
  parameters: Record<string, any>;
  selected: boolean;
  minimized: boolean;
}

export interface NodeExecutionContext {
  getInputValue: (socketId: string) => any;
  setOutputValue: (socketId: string, value: any) => void;
  getParameter: (key: string) => any;
  setParameter: (key: string, value: any) => void;
}

export interface NodeDefinition {
  type: string;
  title: string;
  category: string;
  description: string;
  inputs: Omit<NodeSocket, 'id' | 'connected' | 'value'>[];
  outputs: Omit<NodeSocket, 'id' | 'connected' | 'value'>[];
  parameters: Record<string, ParameterDefinition>;
  defaultSize: Size;
  execute: (context: NodeExecutionContext) => void | Promise<void>;
  validate?: (context: NodeExecutionContext) => ValidationResult;
}

export interface ParameterDefinition {
  type: 'string' | 'number' | 'boolean' | 'select' | 'multiline';
  defaultValue: any;
  options?: string[]; // For select type
  min?: number; // For number type
  max?: number; // For number type
  step?: number; // For number type
}

export interface ValidationResult {
  valid: boolean;
  errors: string[];
  warnings: string[];
}

export const SocketType = {
  INPUT: 'input',
  OUTPUT: 'output'
} as const;

export type SocketType = typeof SocketType[keyof typeof SocketType];

export const DataType = {
  STRING: 'string',
  NUMBER: 'number',
  BOOLEAN: 'boolean',
  OBJECT: 'object',
  ARRAY: 'array',
  ANY: 'any'
} as const;

export type DataType = typeof DataType[keyof typeof DataType];

export interface NodeGraph {
  nodes: Record<string, NodeBase>;
  connections: Record<string, NodeConnection>;
  selectedNodes: string[];
  viewport: {
    position: Vector2;
    zoom: number;
  };
}

export interface NodeSystemConfig {
  snapToGrid: boolean;
  gridSize: number;
  showGrid: boolean;
  enableValidation: boolean;
  executionMode: 'manual' | 'auto';
}