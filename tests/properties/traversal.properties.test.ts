/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { NodeTraverser } from '../../src/plugin/node-traverser';
import { ExtractedNode } from '../../src/types';

// Generator for mock Figma nodes with hierarchical structure
const mockNodeArbitrary: fc.Arbitrary<SceneNode> = fc.letrec(tie => ({
  node: fc.record({
    id: fc.string({ minLength: 1 }),
    name: fc.string({ minLength: 1 }),
    type: fc.constantFrom('FRAME', 'GROUP', 'RECTANGLE', 'TEXT', 'COMPONENT'),
    visible: fc.boolean(),
    locked: fc.boolean(),
    children: fc.oneof(
      fc.constant(undefined),
      fc.array(tie('node') as fc.Arbitrary<SceneNode>, { maxLength: 3 })
    ),
  }) as fc.Arbitrary<SceneNode>,
})).node;

describe('Node Traversal Properties', () => {
  // Feature: figma-extractor, Property 1: Complete Node Traversal
  // Validates: Requirements 1.1
  it('Property 1: For any set of selected Figma nodes, extracting them should result in output that includes all descendants', () => {
    fc.assert(
      fc.property(
        fc.array(mockNodeArbitrary, { minLength: 1, maxLength: 5 }),
        (nodes: SceneNode[]) => {
          const traverser = new NodeTraverser();
          const result = traverser.traverse(nodes);

          // Count all nodes in the input tree
          const countNodes = (node: SceneNode): number => {
            let count = 1;
            if ('children' in node && node.children) {
              count += node.children.reduce((sum, child) => sum + countNodes(child), 0);
            }
            return count;
          };

          const totalInputNodes = nodes.reduce((sum, node) => sum + countNodes(node), 0);

          // Count all nodes in the output tree
          const countExtractedNodes = (node: ExtractedNode): number => {
            let count = 1;
            if (node.children) {
              count += node.children.reduce((sum, child) => sum + countExtractedNodes(child), 0);
            }
            return count;
          };

          const totalOutputNodes = result.reduce((sum, node) => sum + countExtractedNodes(node), 0);

          // Verify that all nodes are included
          expect(totalOutputNodes).toBe(totalInputNodes);

          // Verify that the root level has the same number of nodes
          expect(result.length).toBe(nodes.length);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 3: Hierarchical Structure Preservation
  // Validates: Requirements 1.4, 4.2
  it('Property 3: For any node tree, the parent-child relationships in the extracted output should match the source Figma tree', () => {
    fc.assert(
      fc.property(
        fc.array(mockNodeArbitrary, { minLength: 1, maxLength: 5 }),
        (nodes: SceneNode[]) => {
          const traverser = new NodeTraverser();
          const result = traverser.traverse(nodes);

          // Verify hierarchical structure is preserved
          const verifyStructure = (inputNode: SceneNode, outputNode: ExtractedNode): boolean => {
            // Verify basic properties match
            expect(outputNode.id).toBe(inputNode.id);
            expect(outputNode.name).toBe(inputNode.name);
            expect(outputNode.type).toBe(inputNode.type);

            // Check children structure
            const inputHasChildren = 'children' in inputNode && inputNode.children && inputNode.children.length > 0;
            const outputHasChildren = outputNode.children && outputNode.children.length > 0;

            expect(outputHasChildren).toBe(inputHasChildren);

            if (inputHasChildren && outputHasChildren) {
              const inputChildren = (inputNode as any).children;
              const outputChildren = outputNode.children!;

              // Verify same number of children
              expect(outputChildren.length).toBe(inputChildren.length);

              // Recursively verify each child
              for (let i = 0; i < inputChildren.length; i++) {
                verifyStructure(inputChildren[i], outputChildren[i]);
              }
            }

            return true;
          };

          // Verify structure for each root node
          for (let i = 0; i < nodes.length; i++) {
            verifyStructure(nodes[i], result[i]);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
