import React, { useState } from 'react';
import { useNodeSystem } from '../store/NodeSystemStore';
import './NodePalette.css';

export const NodePalette: React.FC = () => {
  const { nodeDefinitions, addNode, graph } = useNodeSystem();
  const [isOpen, setIsOpen] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');

  // Group nodes by category
  const nodesByCategory = Object.values(nodeDefinitions).reduce((acc, definition) => {
    if (!acc[definition.category]) {
      acc[definition.category] = [];
    }
    acc[definition.category].push(definition);
    return acc;
  }, {} as Record<string, typeof nodeDefinitions[string][]>);

  const filteredCategories = Object.entries(nodesByCategory).reduce((acc, [category, nodes]) => {
    const filteredNodes = nodes.filter(node => 
      node.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      node.description.toLowerCase().includes(searchTerm.toLowerCase())
    );
    
    if (filteredNodes.length > 0) {
      acc[category] = filteredNodes;
    }
    
    return acc;
  }, {} as Record<string, typeof nodeDefinitions[string][]>);

  const handleAddNode = (nodeType: string) => {
    // Add node at center of viewport
    const centerX = (-graph.viewport.position.x + 400) / graph.viewport.zoom;
    const centerY = (-graph.viewport.position.y + 300) / graph.viewport.zoom;
    
    addNode(nodeType, { x: centerX, y: centerY });
  };

  return (
    <div className={`node-palette ${isOpen ? 'open' : 'closed'}`}>
      <div className="palette-header">
        <h3>Node Library</h3>
        <button 
          className="toggle-button"
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? '◀' : '▶'}
        </button>
      </div>
      
      {isOpen && (
        <>
          <div className="palette-search">
            <input
              type="text"
              placeholder="Search nodes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-input"
            />
          </div>
          
          <div className="palette-content">
            {Object.entries(filteredCategories).map(([category, nodes]) => (
              <div key={category} className="node-category">
                <h4 className="category-title">{category}</h4>
                <div className="category-nodes">
                  {nodes.map(node => (
                    <div
                      key={node.type}
                      className="palette-node"
                      onClick={() => handleAddNode(node.type)}
                      title={node.description}
                    >
                      <div className="node-icon">
                        {node.category.charAt(0)}
                      </div>
                      <div className="node-info">
                        <div className="node-name">{node.title}</div>
                        <div className="node-desc">{node.description}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            
            {Object.keys(filteredCategories).length === 0 && (
              <div className="no-results">
                No nodes found matching "{searchTerm}"
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};