<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# NodeSys - Professional Node System Editor

This project is a professional, extensible node-based editor similar to Blender and Unreal Engine, built with React, TypeScript, and Vite.

## Project Overview

### Architecture
- **Frontend**: React 18 + TypeScript + Vite
- **State Management**: Zustand with subscriptions
- **UI Framework**: Custom CSS with professional dark theme
- **Interactions**: @use-gesture/react for drag operations
- **Type System**: Comprehensive TypeScript definitions

### Core Features
- Visual node editor with canvas-based rendering
- Extensible node system with plugin architecture
- Real-time execution engine with topological sorting
- Type-safe connections with visual color coding
- Professional UI with node palette and output panel

### Development Guidelines

#### Code Style
- Use TypeScript strict mode
- Follow React functional component patterns
- Implement proper error boundaries
- Use semantic naming conventions
- Keep components focused and single-purpose

#### Node System Extension
- All nodes must implement `NodeDefinition` interface
- Use the `DataType` enum for socket typing
- Implement proper validation in node execution
- Follow the execution context pattern for I/O

#### State Management
- Use Zustand store for all global state
- Implement proper subscriptions for reactive updates
- Follow immutable update patterns
- Use proper TypeScript typing for store slices

#### Styling
- Use CSS modules or scoped CSS files
- Follow the established dark theme palette
- Implement proper responsive design
- Use consistent spacing and typography

### Key Files
- `src/store/NodeSystemStore.ts`: Central state management
- `src/types/NodeTypes.ts`: Core type definitions
- `src/components/NodeEditor.tsx`: Main editor component
- `src/nodes/StringNodes.ts`: Example node implementations

### Extension Points
- Add new node types by implementing `NodeDefinition`
- Extend `DataType` for custom socket types
- Create new UI themes via CSS custom properties
- Implement custom execution modes via store config

When working on this project, prioritize type safety, extensibility, and professional UI/UX patterns.