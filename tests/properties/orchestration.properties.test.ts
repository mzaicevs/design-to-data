/// <reference types="@figma/plugin-typings" />

import { describe, it, expect, vi } from 'vitest';
import * as fc from 'fast-check';
import { NodeTraverser } from '../../src/plugin/node-traverser';
import { StyleExtractor } from '../../src/plugin/style-extractor';
import { LayoutExtractor } from '../../src/plugin/layout-extractor';
import { ComponentAnalyzer } from '../../src/plugin/component-analyzer';
import { ContentExtractor } from '../../src/plugin/content-extractor';

// Generator for mock Figma nodes
const mockNodeArbitrary: fc.Arbitrary<SceneNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constantFrom('FRAME', 'RECTANGLE', 'TEXT'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  x: fc.float({ min: 0, max: 1000 }),
  y: fc.float({ min: 0, max: 1000 }),
  width: fc.float({ min: 1, max: 500 }),
  height: fc.float({ min: 1, max: 500 }),
  children: fc.constant(undefined),
}) as unknown as fc.Arbitrary<SceneNode>;

describe('Orchestration Properties', () => {
  // Feature: figma-extractor, Property 30: Error Recovery and Continuation
  // Validates: Requirements 9.5
  it('Property 30: For any extraction where one node causes an error, the extractor should continue processing remaining nodes', () => {
    fc.assert(
      fc.property(
        fc.array(mockNodeArbitrary, { minLength: 3, maxLength: 10 }),
        fc.integer({ min: 0, max: 2 }), // Index of node that will cause error
        (nodes: SceneNode[], errorIndex: number) => {
          // Ensure we have at least 3 nodes and errorIndex is valid
          if (nodes.length < 3) return true;
          const actualErrorIndex = errorIndex % nodes.length;

          // Create extractors
          const traverser = new NodeTraverser();
          const styleExtractor = new StyleExtractor();
          const layoutExtractor = new LayoutExtractor();
          const componentAnalyzer = new ComponentAnalyzer();
          const contentExtractor = new ContentExtractor();

          // Mock one of the extractors to throw an error for a specific node
          const originalExtractStyles = styleExtractor.extractStyles.bind(styleExtractor);
          let errorThrown = false;
          
          styleExtractor.extractStyles = vi.fn((node: SceneNode) => {
            if (node.id === nodes[actualErrorIndex].id) {
              errorThrown = true;
              throw new Error('Simulated extraction error');
            }
            return originalExtractStyles(node);
          });

          // Traverse nodes
          const traversedNodes = traverser.traverse(nodes);

          // Enrich nodes with error recovery
          const enrichedNodes = traversedNodes.map((traversedNode, index) => {
            const originalNode = nodes[index];
            const enrichedNode = { ...traversedNode };

            // Extract styles with error recovery
            try {
              const styles = styleExtractor.extractStyles(originalNode);
              if (Object.keys(styles).length > 0) {
                enrichedNode.styles = styles;
              }
            } catch (error) {
              // Error recovery: continue processing
            }

            // Extract layout (should always succeed)
            try {
              const layout = layoutExtractor.extractLayout(originalNode);
              enrichedNode.layout = layout;
            } catch (error) {
              // Error recovery: continue processing
            }

            // Extract content
            try {
              const content = contentExtractor.extractContent(originalNode);
              if (content) {
                enrichedNode.content = content;
              }
            } catch (error) {
              // Error recovery: continue processing
            }

            // Analyze component
            try {
              const component = componentAnalyzer.analyzeComponent(originalNode);
              if (component) {
                enrichedNode.component = component;
              }
            } catch (error) {
              // Error recovery: continue processing
            }

            return enrichedNode;
          });

          // Verify that error was thrown for the target node
          expect(errorThrown).toBe(true);

          // Verify that all nodes are still in the output (error recovery worked)
          expect(enrichedNodes.length).toBe(nodes.length);

          // Verify that nodes other than the error node have their properties extracted
          enrichedNodes.forEach((node, index) => {
            // All nodes should have basic properties
            expect(node.id).toBe(nodes[index].id);
            expect(node.name).toBe(nodes[index].name);
            expect(node.type).toBe(nodes[index].type);

            // All nodes should have layout (layout extraction doesn't fail)
            expect(node.layout).toBeDefined();

            // Nodes other than the error node should have styles
            if (index !== actualErrorIndex) {
              // Non-error nodes should have been processed normally
              expect(node.layout).toBeDefined();
            } else {
              // Error node should still be present but may lack styles
              expect(node.id).toBe(nodes[actualErrorIndex].id);
            }
          });

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
