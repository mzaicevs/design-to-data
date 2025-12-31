/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import { NodeTraverser } from '../../src/plugin/node-traverser';

describe('NodeTraverser Edge Cases', () => {
  // Edge case for Requirement 9.1: Deeply nested structures
  it('should handle deeply nested structures without errors', () => {
    // Create a deeply nested structure (10 levels deep)
    let deepestNode: any = {
      id: 'node-10',
      name: 'Level 10',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
    };

    for (let i = 9; i >= 1; i--) {
      deepestNode = {
        id: `node-${i}`,
        name: `Level ${i}`,
        type: 'FRAME',
        visible: true,
        locked: false,
        children: [deepestNode],
      };
    }

    const traverser = new NodeTraverser();
    const result = traverser.traverse([deepestNode as SceneNode]);

    // Verify the structure is preserved
    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('node-1');

    // Traverse down to verify all levels
    let current = result[0];
    for (let i = 1; i <= 9; i++) {
      expect(current.id).toBe(`node-${i}`);
      expect(current.children).toBeDefined();
      expect(current.children).toHaveLength(1);
      current = current.children![0];
    }
    expect(current.id).toBe('node-10');
  });

  // Edge case for Requirement 9.3: Invisible nodes
  it('should include invisible nodes and mark their visibility state', () => {
    const nodes: any[] = [
      {
        id: 'visible-node',
        name: 'Visible Node',
        type: 'FRAME',
        visible: true,
        locked: false,
      },
      {
        id: 'invisible-node',
        name: 'Invisible Node',
        type: 'FRAME',
        visible: false,
        locked: false,
      },
    ];

    const traverser = new NodeTraverser();
    const result = traverser.traverse(nodes as SceneNode[]);

    expect(result).toHaveLength(2);
    expect(result[0].visible).toBe(true);
    expect(result[1].visible).toBe(false);
  });

  // Edge case for Requirement 9.4: Locked nodes
  it('should extract locked nodes normally', () => {
    const nodes: any[] = [
      {
        id: 'unlocked-node',
        name: 'Unlocked Node',
        type: 'FRAME',
        visible: true,
        locked: false,
      },
      {
        id: 'locked-node',
        name: 'Locked Node',
        type: 'FRAME',
        visible: true,
        locked: true,
      },
    ];

    const traverser = new NodeTraverser();
    const result = traverser.traverse(nodes as SceneNode[]);

    expect(result).toHaveLength(2);
    expect(result[0].locked).toBe(false);
    expect(result[1].locked).toBe(true);
  });

  // Edge case for Requirement 9.2: Nodes with missing properties
  it('should handle nodes with missing or undefined properties using sensible defaults', () => {
    const nodes: any[] = [
      {
        id: 'node-with-missing-props',
        name: 'Node',
        type: 'RECTANGLE',
        // visible and locked are undefined
      },
    ];

    const traverser = new NodeTraverser();
    const result = traverser.traverse(nodes as SceneNode[]);

    expect(result).toHaveLength(1);
    expect(result[0].id).toBe('node-with-missing-props');
    expect(result[0].name).toBe('Node');
    expect(result[0].type).toBe('RECTANGLE');
    // Should use sensible defaults
    expect(result[0].visible).toBe(true);
    expect(result[0].locked).toBe(false);
  });

  // Additional edge case: Empty children array
  it('should handle nodes with empty children array', () => {
    const nodes: any[] = [
      {
        id: 'parent-node',
        name: 'Parent',
        type: 'FRAME',
        visible: true,
        locked: false,
        children: [],
      },
    ];

    const traverser = new NodeTraverser();
    const result = traverser.traverse(nodes as SceneNode[]);

    expect(result).toHaveLength(1);
    expect(result[0].children).toEqual([]);
  });

  // Additional edge case: Mixed node types
  it('should handle different node types correctly', () => {
    const nodes: any[] = [
      {
        id: 'frame-node',
        name: 'Frame',
        type: 'FRAME',
        visible: true,
        locked: false,
        children: [
          {
            id: 'text-node',
            name: 'Text',
            type: 'TEXT',
            visible: true,
            locked: false,
          },
          {
            id: 'rect-node',
            name: 'Rectangle',
            type: 'RECTANGLE',
            visible: true,
            locked: false,
          },
        ],
      },
      {
        id: 'component-node',
        name: 'Component',
        type: 'COMPONENT',
        visible: true,
        locked: false,
      },
    ];

    const traverser = new NodeTraverser();
    const result = traverser.traverse(nodes as SceneNode[]);

    expect(result).toHaveLength(2);
    expect(result[0].type).toBe('FRAME');
    expect(result[0].children).toHaveLength(2);
    expect(result[0].children![0].type).toBe('TEXT');
    expect(result[0].children![1].type).toBe('RECTANGLE');
    expect(result[1].type).toBe('COMPONENT');
  });
});
