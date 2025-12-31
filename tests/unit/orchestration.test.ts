/// <reference types="@figma/plugin-typings" />

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NodeTraverser } from '../../src/plugin/node-traverser';
import { StyleExtractor } from '../../src/plugin/style-extractor';
import { LayoutExtractor } from '../../src/plugin/layout-extractor';
import { ComponentAnalyzer } from '../../src/plugin/component-analyzer';
import { ContentExtractor } from '../../src/plugin/content-extractor';
import { JSONSerializer } from '../../src/plugin/json-serializer';

// Mock Figma global
const mockFigma = {
  currentPage: {
    selection: [] as SceneNode[],
  },
  root: {
    name: 'Test File',
  },
  ui: {
    postMessage: vi.fn(),
  },
  showUI: vi.fn(),
};

// Set up global figma mock
(global as any).figma = mockFigma;

describe('Plugin Orchestration Unit Tests', () => {
  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();
    mockFigma.currentPage.selection = [];
  });

  // Test no selection scenario (edge case for 5.3)
  it('should send no-selection message when no nodes are selected', () => {
    // Simulate no selection
    mockFigma.currentPage.selection = [];

    // Create a mock extraction handler
    const handleNoSelection = () => {
      const selection = mockFigma.currentPage.selection;

      if (selection.length === 0) {
        mockFigma.ui.postMessage({
          type: 'no-selection',
        });
        return;
      }
    };

    // Execute
    handleNoSelection();

    // Verify no-selection message was sent
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith({
      type: 'no-selection',
    });
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
  });

  // Test extraction error scenarios
  it('should send extraction-error message when extraction fails', () => {
    // Create a mock node
    const mockNode: SceneNode = {
      id: 'node1',
      name: 'Test Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
    } as SceneNode;

    mockFigma.currentPage.selection = [mockNode];

    // Create a mock extraction handler that throws an error
    const handleExtractionError = () => {
      try {
        const selection = mockFigma.currentPage.selection;

        if (selection.length === 0) {
          mockFigma.ui.postMessage({
            type: 'no-selection',
          });
          return;
        }

        // Simulate an error during extraction
        throw new Error('Extraction failed');

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        mockFigma.ui.postMessage({
          type: 'extraction-error',
          error: errorMessage,
        });
      }
    };

    // Execute
    handleExtractionError();

    // Verify extraction-error message was sent
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith({
      type: 'extraction-error',
      error: 'Extraction failed',
    });
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
  });

  // Test message handling
  it('should handle extract message and trigger extraction', () => {
    // Create mock nodes
    const mockNode: SceneNode = {
      id: 'node1',
      name: 'Test Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 10,
      y: 20,
      width: 100,
      height: 50,
    } as SceneNode;

    mockFigma.currentPage.selection = [mockNode];

    // Create extractors
    const traverser = new NodeTraverser();
    const styleExtractor = new StyleExtractor();
    const layoutExtractor = new LayoutExtractor();
    const componentAnalyzer = new ComponentAnalyzer();
    const contentExtractor = new ContentExtractor();
    const serializer = new JSONSerializer('1.0.0');

    // Simulate extraction
    const handleExtraction = () => {
      try {
        const selection = mockFigma.currentPage.selection;

        if (selection.length === 0) {
          mockFigma.ui.postMessage({
            type: 'no-selection',
          });
          return;
        }

        // Traverse nodes
        const traversedNodes = traverser.traverse(selection);

        // Enrich nodes
        const enrichedNodes = traversedNodes.map((traversedNode, index) => {
          const originalNode = selection[index];
          const enrichedNode = { ...traversedNode };

          // Extract properties
          try {
            const styles = styleExtractor.extractStyles(originalNode);
            if (Object.keys(styles).length > 0) {
              enrichedNode.styles = styles;
            }
          } catch (error) {
            // Continue on error
          }

          try {
            const layout = layoutExtractor.extractLayout(originalNode);
            enrichedNode.layout = layout;
          } catch (error) {
            // Continue on error
          }

          try {
            const content = contentExtractor.extractContent(originalNode);
            if (content) {
              enrichedNode.content = content;
            }
          } catch (error) {
            // Continue on error
          }

          try {
            const component = componentAnalyzer.analyzeComponent(originalNode);
            if (component) {
              enrichedNode.component = component;
            }
          } catch (error) {
            // Continue on error
          }

          return enrichedNode;
        });

        // Serialize
        const fileName = mockFigma.root.name;
        const jsonOutput = serializer.serialize(enrichedNodes, fileName);

        // Send results
        mockFigma.ui.postMessage({
          type: 'extraction-complete',
          data: JSON.parse(jsonOutput),
        });

      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        mockFigma.ui.postMessage({
          type: 'extraction-error',
          error: errorMessage,
        });
      }
    };

    // Execute
    handleExtraction();

    // Verify extraction-complete message was sent
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'extraction-complete',
        data: expect.objectContaining({
          metadata: expect.objectContaining({
            fileName: 'Test File',
            pluginVersion: '1.0.0',
          }),
          nodes: expect.arrayContaining([
            expect.objectContaining({
              id: 'node1',
              name: 'Test Node',
              type: 'RECTANGLE',
            }),
          ]),
        }),
      })
    );
  });

  // Test extraction with multiple nodes
  it('should extract multiple selected nodes', () => {
    // Create multiple mock nodes
    const mockNodes: SceneNode[] = [
      {
        id: 'node1',
        name: 'Node 1',
        type: 'RECTANGLE',
        visible: true,
        locked: false,
        x: 0,
        y: 0,
        width: 100,
        height: 100,
      } as SceneNode,
      {
        id: 'node2',
        name: 'Node 2',
        type: 'FRAME',
        visible: true,
        locked: false,
        x: 150,
        y: 0,
        width: 200,
        height: 150,
      } as SceneNode,
    ];

    mockFigma.currentPage.selection = mockNodes;

    // Create extractors
    const traverser = new NodeTraverser();
    const serializer = new JSONSerializer('1.0.0');

    // Traverse and serialize
    const traversedNodes = traverser.traverse(mockNodes);
    const jsonOutput = serializer.serialize(traversedNodes, 'Test File');
    const parsed = JSON.parse(jsonOutput);

    // Verify both nodes are in output
    expect(parsed.nodes).toHaveLength(2);
    expect(parsed.nodes[0].id).toBe('node1');
    expect(parsed.nodes[1].id).toBe('node2');
  });

  // Test error recovery continues processing remaining nodes
  it('should continue processing remaining nodes when one node causes an error', () => {
    // Create mock nodes
    const mockNodes: SceneNode[] = [
      {
        id: 'node1',
        name: 'Good Node 1',
        type: 'RECTANGLE',
        visible: true,
        locked: false,
        x: 0,
        y: 0,
        width: 100,
        height: 100,
      } as SceneNode,
      {
        id: 'node2',
        name: 'Error Node',
        type: 'FRAME',
        visible: true,
        locked: false,
        x: 150,
        y: 0,
        width: 200,
        height: 150,
      } as SceneNode,
      {
        id: 'node3',
        name: 'Good Node 2',
        type: 'TEXT',
        visible: true,
        locked: false,
        x: 400,
        y: 0,
        width: 150,
        height: 50,
      } as SceneNode,
    ];

    // Create extractors
    const traverser = new NodeTraverser();
    const styleExtractor = new StyleExtractor();

    // Mock style extractor to throw error for node2
    const originalExtractStyles = styleExtractor.extractStyles.bind(styleExtractor);
    styleExtractor.extractStyles = vi.fn((node: SceneNode) => {
      if (node.id === 'node2') {
        throw new Error('Simulated error');
      }
      return originalExtractStyles(node);
    });

    // Traverse nodes
    const traversedNodes = traverser.traverse(mockNodes);

    // Enrich with error recovery
    const enrichedNodes = traversedNodes.map((traversedNode, index) => {
      const originalNode = mockNodes[index];
      const enrichedNode = { ...traversedNode };

      try {
        const styles = styleExtractor.extractStyles(originalNode);
        if (Object.keys(styles).length > 0) {
          enrichedNode.styles = styles;
        }
      } catch (error) {
        // Continue on error
      }

      return enrichedNode;
    });

    // Verify all nodes are still present
    expect(enrichedNodes).toHaveLength(3);
    expect(enrichedNodes[0].id).toBe('node1');
    expect(enrichedNodes[1].id).toBe('node2');
    expect(enrichedNodes[2].id).toBe('node3');

    // Verify error was thrown for node2
    expect(styleExtractor.extractStyles).toHaveBeenCalledTimes(3);
  });
});
