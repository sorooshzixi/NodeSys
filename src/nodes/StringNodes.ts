import type { NodeDefinition } from '../types/NodeTypes';
import { DataType } from '../types/NodeTypes';

/**
 * String processing nodes for the template implementation
 * These serve as examples and provide basic string manipulation functionality
 */

export const stringInputNode: NodeDefinition = {
  type: 'string_input',
  title: 'String',
  category: 'Input',
  description: 'Input a string value',
  inputs: [],
  outputs: [
    {
      name: 'Value',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {
    value: {
      type: 'multiline',
      defaultValue: 'Hello World'
    }
  },
  defaultSize: { width: 200, height: 120 },
  execute: (context) => {
    const value = context.getParameter('value');
    context.setOutputValue('output_0', value);
  }
};

export const stringConcatNode: NodeDefinition = {
  type: 'string_concat',
  title: 'Concatenate',
  category: 'String',
  description: 'Concatenate two or more strings',
  inputs: [
    {
      name: 'String A',
      type: 'input',
      dataType: DataType.STRING
    },
    {
      name: 'String B',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Result',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {
    separator: {
      type: 'string',
      defaultValue: ''
    }
  },
  defaultSize: { width: 180, height: 140 },
  execute: (context) => {
    const stringA = context.getInputValue('input_0') || '';
    const stringB = context.getInputValue('input_1') || '';
    const separator = context.getParameter('separator') || '';
    
    const result = stringA + separator + stringB;
    context.setOutputValue('output_0', result);
  }
};

export const stringReplaceNode: NodeDefinition = {
  type: 'string_replace',
  title: 'Replace',
  category: 'String',
  description: 'Replace occurrences of a substring',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Output',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {
    search: {
      type: 'string',
      defaultValue: 'search'
    },
    replace: {
      type: 'string',
      defaultValue: 'replace'
    },
    useRegex: {
      type: 'boolean',
      defaultValue: false
    },
    caseSensitive: {
      type: 'boolean',
      defaultValue: true
    }
  },
  defaultSize: { width: 200, height: 180 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    const search = context.getParameter('search') || '';
    const replace = context.getParameter('replace') || '';
    const useRegex = context.getParameter('useRegex') || false;
    const caseSensitive = context.getParameter('caseSensitive') || true;
    
    let result = input;
    
    if (useRegex) {
      const flags = caseSensitive ? 'g' : 'gi';
      const regex = new RegExp(search, flags);
      result = input.replace(regex, replace);
    } else {
      if (caseSensitive) {
        result = input.replaceAll(search, replace);
      } else {
        // Case-insensitive replacement
        const searchValue = search.toLowerCase();
        let currentInput = input;
        let currentPos = 0;
        result = '';
        
        while (currentPos < currentInput.length) {
          const lowerInput = currentInput.toLowerCase();
          const index = lowerInput.indexOf(searchValue, currentPos);
          
          if (index === -1) {
            result += currentInput.slice(currentPos);
            break;
          }
          
          result += currentInput.slice(currentPos, index) + replace;
          currentPos = index + search.length;
        }
      }
    }
    
    context.setOutputValue('output_0', result);
  }
};

export const stringUpperCaseNode: NodeDefinition = {
  type: 'string_uppercase',
  title: 'Upper Case',
  category: 'String',
  description: 'Convert string to uppercase',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Output',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {},
  defaultSize: { width: 160, height: 100 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    context.setOutputValue('output_0', input.toUpperCase());
  }
};

export const stringLowerCaseNode: NodeDefinition = {
  type: 'string_lowercase',
  title: 'Lower Case',
  category: 'String',
  description: 'Convert string to lowercase',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Output',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {},
  defaultSize: { width: 160, height: 100 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    context.setOutputValue('output_0', input.toLowerCase());
  }
};

export const stringTrimNode: NodeDefinition = {
  type: 'string_trim',
  title: 'Trim',
  category: 'String',
  description: 'Remove whitespace from string ends',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Output',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {
    trimStart: {
      type: 'boolean',
      defaultValue: true
    },
    trimEnd: {
      type: 'boolean',
      defaultValue: true
    }
  },
  defaultSize: { width: 160, height: 120 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    const trimStart = context.getParameter('trimStart');
    const trimEnd = context.getParameter('trimEnd');
    
    let result = input;
    if (trimStart && trimEnd) {
      result = input.trim();
    } else if (trimStart) {
      result = input.trimStart();
    } else if (trimEnd) {
      result = input.trimEnd();
    }
    
    context.setOutputValue('output_0', result);
  }
};

export const stringSplitNode: NodeDefinition = {
  type: 'string_split',
  title: 'Split',
  category: 'String',
  description: 'Split string into array',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [
    {
      name: 'Array',
      type: 'output',
      dataType: DataType.ARRAY
    },
    {
      name: 'Count',
      type: 'output',
      dataType: DataType.NUMBER
    }
  ],
  parameters: {
    separator: {
      type: 'string',
      defaultValue: ','
    },
    limit: {
      type: 'number',
      defaultValue: 0,
      min: 0
    }
  },
  defaultSize: { width: 160, height: 140 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    const separator = context.getParameter('separator') || ',';
    const limit = context.getParameter('limit') || 0;
    
    const result = limit > 0 ? input.split(separator, limit) : input.split(separator);
    
    context.setOutputValue('output_0', result);
    context.setOutputValue('output_1', result.length);
  }
};

export const intToStringNode: NodeDefinition = {
  type: 'int_to_string',
  title: 'Int to String',
  category: 'Conversion',
  description: 'Convert an integer to its string representation',
  inputs: [
    {
      name: 'Value',
      type: 'input',
      dataType: DataType.NUMBER
    }
  ],
  outputs: [
    {
      name: 'String',
      type: 'output',
      dataType: DataType.STRING
    }
  ],
  parameters: {
    radix: {
      type: 'number',
      defaultValue: 10,
      min: 2,
      max: 36
    }
  },
  defaultSize: { width: 180, height: 140 },
  execute: (context) => {
    const rawValue = context.getInputValue('input_0');
    const radixParam = context.getParameter('radix');

    const radix = Number.isFinite(radixParam) ? Math.min(36, Math.max(2, Math.trunc(radixParam))) : 10;
    const numericValue = typeof rawValue === 'number' ? Math.trunc(rawValue) : Number.parseInt(String(rawValue), 10);

    const result = Number.isFinite(numericValue) ? numericValue.toString(radix) : '';
    context.setOutputValue('output_0', result);
  }
};

export const valueNode: NodeDefinition = {
  type: 'value_node',
  title: 'Value',
  category: 'Input',
  description: 'Output a value',
  inputs: [],
  outputs: [
    {
      name: 'Value',
      type: 'output',
      dataType: DataType.ANY
    }
  ],
  parameters: {
    value: {
      type: 'number',
      defaultValue: 0
    }
  },
  defaultSize: { width: 200, height: 120 },
  execute: (context) => {
    const value = context.getParameter('value');
    context.setOutputValue('output_0', value);
  }
};  

export const stringOutputNode: NodeDefinition = {
  type: 'string_output',
  title: 'String Output',
  category: 'Output',
  description: 'Display string output',
  inputs: [
    {
      name: 'Input',
      type: 'input',
      dataType: DataType.STRING
    }
  ],
  outputs: [],
  parameters: {},
  defaultSize: { width: 200, height: 100 },
  execute: (context) => {
    const input = context.getInputValue('input_0') || '';
    // This will be handled by the UI component
    console.log('String Output:', input);
  }
};




// Export all string nodes as a collection
export const stringNodes = [
  stringInputNode,
  stringConcatNode,
  stringReplaceNode,
  stringUpperCaseNode,
  stringLowerCaseNode,
  stringTrimNode,
  stringSplitNode,
  intToStringNode,
  stringOutputNode,
  valueNode
];