import React, { useEffect, useState } from 'react';
import { useNodeSystem } from '../store/NodeSystemStore';
import './OutputPanel.css';

export const OutputPanel: React.FC = () => {
  const { graph, executionResults, executeGraph, isExecuting } = useNodeSystem();
  const [output, setOutput] = useState<string>('');
  const [isOpen, setIsOpen] = useState(true);

  // Find string output nodes and display their results
  useEffect(() => {
    const outputNodes = Object.values(graph.nodes).filter(node => node.type === 'string_output');
    
    if (outputNodes.length > 0) {
      const results = outputNodes.map(node => {
        const inputSocket = node.inputs[0];
        if (inputSocket) {
          const connection = Object.values(graph.connections)
            .find(conn => conn.toSocketId === inputSocket.id);
          
          if (connection) {
            const value = executionResults[connection.fromSocketId];
            return `${node.title}: ${value ?? '(empty)'}`;
          }
        }
        return `${node.title}: (no input)`;
      });
      
      setOutput(results.join('\n'));
    } else {
      setOutput('No output nodes in graph');
    }
  }, [graph.nodes, graph.connections, executionResults]);

  const handleExecute = () => {
    console.log('🎬 Execute button clicked, calling executeGraph()');
    executeGraph();
  };

  const handleClear = () => {
    setOutput('');
  };

  return (
    <div className={`output-panel ${isOpen ? 'open' : 'closed'}`}>
      <div className="output-header">
        <h3>Output</h3>
        <div className="output-controls">
          <button 
            onClick={handleExecute}
            disabled={isExecuting}
            className="execute-button"
            title="Execute Graph"
          >
            {isExecuting ? '⏳' : '▷'}
          </button>
          <button 
            onClick={handleClear}
            className="clear-button"
            title="Clear Output"
          >
            🗑️
          </button>
          <button 
            className="toggle-button"
            onClick={() => setIsOpen(!isOpen)}
          >
            {isOpen ? '▼' : '▲'}
          </button>
        </div>
      </div>
      
      {isOpen && (
        <div className="output-content">
          <textarea
            className="output-text"
            value={output}
            readOnly
            placeholder="Output will appear here..."
          />
        </div>
      )}
    </div>
  );
};