import { useEffect } from 'react';
import { NodeEditor } from './components/NodeEditor';
import { useNodeSystem } from './store/NodeSystemStore';
import { stringNodes } from './nodes/StringNodes';
import './App.css';

function App() {
  const { registerNodeType } = useNodeSystem();

  // Register all string processing nodes on app start
  useEffect(() => {
    stringNodes.forEach(nodeDefinition => {
      registerNodeType(nodeDefinition);
    });
  }, [registerNodeType]);

  return (
    <div className="app">
      <NodeEditor />
    </div>
  );
}

export default App;
