# NodeSys - Professional Node System Editor

A professional, extensible node-based editor similar to Blender and Unreal Engine, built with React, TypeScript, and Vite. This system provides a solid foundation for creating visual programming interfaces with drag-and-drop nodes, connections, and real-time execution.

## 🚀 Features

### Core Node System
- **Visual Node Editor**: Drag-and-drop interface with canvas-based rendering
- **Type-Safe Architecture**: Full TypeScript support with comprehensive type definitions
- **Extensible Framework**: Easy-to-use plugin system for adding new node types
- **Real-time Execution**: Auto-execution or manual execution modes
- **Visual Connections**: Bezier curve connections with type-based coloring
- **Smart Validation**: Connection validation and error checking

### User Interface
- **Professional UI**: Dark theme optimized for long development sessions
- **Responsive Design**: Works on desktop and mobile devices
- **Node Palette**: Searchable library of available nodes with categories
- **Output Panel**: Real-time display of execution results
- **Grid System**: Optional snap-to-grid for precise node placement
- **Viewport Navigation**: Pan and zoom with gesture support

### String Processing Template
- **Input/Output Nodes**: String input and output nodes with text areas
- **Text Manipulation**: Concatenation, replacement, case conversion, trimming
- **Advanced Operations**: Regular expression support, array splitting
- **Real-time Preview**: Live output updates as you modify parameters

## 📦 Installation

### Prerequisites
- Node.js 18+ and npm/yarn
- Modern web browser with ES2020 support

### Setup
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Build for production
npm run build
```

### VS Code Integration
Open the project in VS Code and use:
- `Ctrl+Shift+P` → "Tasks: Run Task" → "Start Development Server"
- Or use the integrated terminal: `npm run dev`

## 🏗️ Architecture

### Project Structure
```
src/
├── components/          # React components
│   ├── NodeEditor.tsx   # Main editor canvas
│   ├── Node.tsx         # Individual node component
│   ├── Socket.tsx       # Connection sockets
│   ├── Connection.tsx   # Visual connections
│   ├── NodePalette.tsx  # Node library sidebar
│   └── OutputPanel.tsx  # Results display
├── store/               # State management
│   └── NodeSystemStore.ts # Zustand store
├── types/               # TypeScript definitions
│   └── NodeTypes.ts     # Core type definitions
├── nodes/               # Node implementations
│   └── StringNodes.ts   # String processing nodes
└── App.tsx             # Main application
```

### Core Components

#### NodeSystemStore
The central state management system using Zustand:
- Graph state (nodes, connections, viewport)
- Node type registry
- Execution engine
- Configuration management

#### Type System
Comprehensive TypeScript types ensure type safety:
- `NodeBase`: Core node structure
- `NodeDefinition`: Template for creating node types
- `NodeSocket`: Input/output connection points
- `DataType`: Supported data types with visual coding

### Data Flow
1. **Node Registration**: Node types are registered in the store
2. **Node Creation**: Users add nodes from the palette
3. **Connection**: Visual connections link node sockets
4. **Execution**: Graph executes in topological order
5. **Output**: Results displayed in output panel

## 🔧 Creating Custom Nodes

### Basic Node Structure
```typescript
import type { NodeDefinition } from '../types/NodeTypes';
import { DataType } from '../types/NodeTypes';

export const myCustomNode: NodeDefinition = {
  type: 'my_custom_node',           // Unique identifier
  title: 'My Custom Node',          // Display name
  category: 'Custom',               // Palette category
  description: 'Does custom work',  // Tooltip description
  
  // Input sockets
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  
  // Output sockets  
  outputs: [
    {
      name: 'Output',
      type: 'output', 
      dataType: DataType.STRING
    }
  ],
  
  // User-configurable parameters
  parameters: {
    multiplier: {
      type: 'number',
      defaultValue: 1,
      min: 0,
      max: 100
    }
  },
  
  // Visual appearance
  defaultSize: { width: 200, height: 120 },
  
  // Execution logic
  execute: (context) => {
    const input = context.getInputValue('input_0');
    const multiplier = context.getParameter('multiplier');
    const result = input.repeat(multiplier);
    context.setOutputValue('output_0', result);
  }
};
```

### Parameter Types
- `string`: Text input field
- `multiline`: Multi-line text area
- `number`: Numeric input with min/max/step
- `boolean`: Checkbox
- `select`: Dropdown with options

### Data Types & Visual Coding
- `STRING`: Green connectors
- `NUMBER`: Blue connectors  
- `BOOLEAN`: Orange connectors
- `ARRAY`: Purple connectors
- `OBJECT`: Red connectors
- `ANY`: Gray connectors (accepts any type)

### Advanced Node Features

#### Validation
```typescript
validate: (context) => {
  const input = context.getInputValue('input_0');
  if (!input) {
    return {
      valid: false,
      errors: ['Input is required'],
      warnings: []
    };
  }
  return { valid: true, errors: [], warnings: [] };
}
```

#### Async Execution
```typescript
execute: async (context) => {
  const url = context.getParameter('url');
  const response = await fetch(url);
  const data = await response.text();
  context.setOutputValue('output_0', data);
}
```

## 🎨 UI Customization

### Theming
The system uses CSS custom properties for easy theming:
```css
:root {
  --node-bg: #2d2d2d;
  --node-border: #444;
  --node-selected: #4CAF50;
  --socket-string: #4CAF50;
  --socket-number: #2196F3;
}
```

### Component Styling
Each component has its own CSS file:
- `NodeEditor.css`: Main canvas and grid
- `Node.css`: Node appearance and animations
- `Socket.css`: Connection points
- `NodePalette.css`: Sidebar library
- `OutputPanel.css`: Results display

## 🔌 Extension Points

### Adding New Node Categories
```typescript
// Register multiple nodes at once
const mathNodes = [
  additionNode,
  subtractionNode,
  multiplicationNode
];

mathNodes.forEach(node => {
  registerNodeType(node);
});
```

### Custom Socket Types
```typescript
export const DataType = {
  ...DataType,
  TEXTURE: 'texture',
  MESH: 'mesh',
  MATERIAL: 'material'
} as const;
```

### Execution Hooks
```typescript
// Subscribe to execution events
useNodeSystem.subscribe(
  (state) => state.executionResults,
  (results) => {
    console.log('Execution completed:', results);
  }
);
```

## 🚀 Advanced Usage

### Graph Serialization
```typescript
// Save graph to JSON
const graph = saveGraph();
localStorage.setItem('myGraph', JSON.stringify(graph));

// Load graph from JSON
const saved = JSON.parse(localStorage.getItem('myGraph'));
loadGraph(saved);
```

### Programmatic Node Creation
```typescript
// Add nodes via code
const nodeId = addNode('string_input', { x: 100, y: 100 });
updateParameter(nodeId, 'value', 'Hello World');

// Create connections
connectSockets(nodeId, 'output_0', targetNodeId, 'input_0');
```

### Custom Execution Modes
```typescript
// Manual execution
updateConfig({ executionMode: 'manual' });
executeGraph();

// Auto execution on changes
updateConfig({ executionMode: 'auto' });
```

## 🎯 Best Practices

### Performance
- Use `React.memo` for node components if rendering many nodes
- Implement virtualization for large graphs
- Debounce parameter updates to avoid excessive re-execution

### User Experience
- Provide clear node descriptions and tooltips
- Use consistent visual design language
- Implement undo/redo functionality
- Add keyboard shortcuts for common operations

### Error Handling
- Validate connections at creation time
- Provide meaningful error messages
- Implement graceful degradation for missing nodes
- Add logging for debugging complex graphs

## 🛠️ Development

### Local Development
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run preview      # Preview production build
```

### Testing
```bash
npm run test         # Run unit tests
npm run test:e2e     # Run end-to-end tests
npm run lint         # Run linting
```

### Debugging
- Use browser DevTools for React debugging
- Enable Zustand DevTools for state inspection
- Use VS Code debugger for server-side debugging

## 📚 API Reference

### Store Actions
- `addNode(type, position)`: Create new node
- `removeNode(nodeId)`: Delete node
- `updateNode(nodeId, updates)`: Modify node properties
- `connectSockets(...)`: Create connection
- `executeGraph()`: Run full graph execution
- `registerNodeType(definition)`: Add new node type

### Component Props
Refer to TypeScript definitions in `src/types/NodeTypes.ts` for complete API documentation.

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

### Coding Standards
- Use TypeScript strict mode
- Follow React best practices
- Maintain 80+ character line length
- Add JSDoc comments for public APIs

## 📄 License

MIT License - see LICENSE file for details.

## 🙏 Acknowledgments

- Inspired by Blender's node editor
- Built with React, TypeScript, Vite, and Zustand
- Uses @use-gesture/react for interactions
- Icons and design inspired by modern IDEs

---

**Happy Node Editing!** 🎨⚡

For support or questions, please open an issue in the repository.
