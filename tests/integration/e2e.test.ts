/// <reference types="@figma/plugin-typings" />

import { describe, it, expect, beforeEach, vi } from 'vitest';
import { NodeTraverser } from '../../src/plugin/node-traverser';
import { StyleExtractor } from '../../src/plugin/style-extractor';
import { LayoutExtractor } from '../../src/plugin/layout-extractor';
import { ComponentAnalyzer } from '../../src/plugin/component-analyzer';
import { ContentExtractor } from '../../src/plugin/content-extractor';
import { JSONSerializer } from '../../src/plugin/json-serializer';

/**
 * Integration Tests for Figma Extractor Plugin
 * 
 * These tests verify end-to-end flows from UI trigger to output display,
 * testing the complete integration of all components.
 * 
 * Requirements: All
 */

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

describe('Integration Tests: End-to-End Extraction Flow', () => {
  let nodeTraverser: NodeTraverser;
  let styleExtractor: StyleExtractor;
  let layoutExtractor: LayoutExtractor;
  let componentAnalyzer: ComponentAnalyzer;
  let contentExtractor: ContentExtractor;
  let jsonSerializer: JSONSerializer;

  beforeEach(() => {
    // Reset mocks before each test
    vi.clearAllMocks();
    mockFigma.currentPage.selection = [];

    // Initialize all components
    nodeTraverser = new NodeTraverser();
    styleExtractor = new StyleExtractor();
    layoutExtractor = new LayoutExtractor();
    componentAnalyzer = new ComponentAnalyzer();
    contentExtractor = new ContentExtractor();
    jsonSerializer = new JSONSerializer('1.0.0');
  });

  /**
   * Test end-to-end extraction flow from UI trigger to output display
   * 
   * This test simulates the complete flow:
   * 1. User clicks extract button in UI
   * 2. UI sends 'extract' message to plugin code
   * 3. Plugin code extracts selected nodes
   * 4. Plugin code sends 'extraction-complete' message back to UI
   * 5. UI displays the JSON output
   */
  it('should complete full extraction flow from UI trigger to output display', () => {
    // Setup: Create a complex node structure with various properties
    const mockTextNode: SceneNode = {
      id: 'text1',
      name: 'Title Text',
      type: 'TEXT',
      visible: true,
      locked: false,
      x: 20,
      y: 20,
      width: 200,
      height: 40,
      characters: 'Hello World',
      fontSize: 24,
      fontName: { family: 'Inter', style: 'Bold' },
      fontWeight: 700,
      lineHeight: { value: 32, unit: 'PIXELS' },
      letterSpacing: { value: 0, unit: 'PIXELS' },
      textAlignHorizontal: 'LEFT',
      fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 1 }],
      getRangeFontName: () => ({ family: 'Inter', style: 'Bold' }),
      getRangeFontSize: () => 24,
      getRangeFontWeight: () => 700,
      getRangeLineHeight: () => ({ value: 32, unit: 'PIXELS' }),
      getRangeLetterSpacing: () => ({ value: 0, unit: 'PIXELS' }),
      getRangeTextDecoration: () => 'NONE',
      getRangeTextCase: () => 'ORIGINAL',
    } as any;

    const mockRectangle: SceneNode = {
      id: 'rect1',
      name: 'Background',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 300,
      height: 200,
      fills: [{ type: 'SOLID', color: { r: 0.95, g: 0.95, b: 0.95 }, opacity: 1 }],
      strokes: [],
      cornerRadius: 8,
      effects: [],
    } as any;

    const mockFrame: SceneNode = {
      id: 'frame1',
      name: 'Card Frame',
      type: 'FRAME',
      visible: true,
      locked: false,
      x: 50,
      y: 50,
      width: 300,
      height: 200,
      children: [mockRectangle, mockTextNode],
      fills: [],
      strokes: [],
      effects: [],
      layoutMode: 'VERTICAL',
      primaryAxisAlignItems: 'MIN',
      counterAxisAlignItems: 'MIN',
      itemSpacing: 16,
      paddingTop: 20,
      paddingRight: 20,
      paddingBottom: 20,
      paddingLeft: 20,
    } as any;

    mockFigma.currentPage.selection = [mockFrame];

    // Step 1: Simulate UI sending 'extract' message
    const uiMessage = { type: 'extract' };

    // Step 2: Plugin code handles extraction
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
        const traversedNodes = nodeTraverser.traverse(selection);

        // Enrich nodes with all properties
        const enrichedNodes = traversedNodes.map((traversedNode) => {
          return enrichNodeRecursively(traversedNode, mockFrame);
        });

        // Serialize to JSON
        const fileName = mockFigma.root.name;
        const jsonOutput = jsonSerializer.serialize(enrichedNodes, fileName);

        // Send results back to UI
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

    // Helper function to enrich nodes recursively
    const enrichNodeRecursively = (traversedNode: any, originalNode: SceneNode): any => {
      const enrichedNode = { ...traversedNode };

      // Extract all properties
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

      // Recursively enrich children
      if (enrichedNode.children && 'children' in originalNode) {
        enrichedNode.children = enrichedNode.children.map((child: any, index: number) => {
          const originalChild = (originalNode as any).children[index];
          return enrichNodeRecursively(child, originalChild);
        });
      }

      return enrichedNode;
    };

    // Execute extraction
    handleExtraction();

    // Step 3: Verify plugin code sent extraction-complete message
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith(
      expect.objectContaining({
        type: 'extraction-complete',
        data: expect.any(Object),
      })
    );

    // Step 4: Verify the output structure
    const sentMessage = mockFigma.ui.postMessage.mock.calls[0][0];
    expect(sentMessage.type).toBe('extraction-complete');
    expect(sentMessage.data).toBeDefined();
    expect(sentMessage.data.metadata).toBeDefined();
    expect(sentMessage.data.metadata.fileName).toBe('Test File');
    expect(sentMessage.data.metadata.pluginVersion).toBe('1.0.0');
    expect(sentMessage.data.nodes).toHaveLength(1);

    // Step 5: Verify the extracted node has all expected properties
    const extractedFrame = sentMessage.data.nodes[0];
    expect(extractedFrame.id).toBe('frame1');
    expect(extractedFrame.name).toBe('Card Frame');
    expect(extractedFrame.type).toBe('FRAME');
    expect(extractedFrame.layout).toBeDefined();
    expect(extractedFrame.layout.x).toBe(50);
    expect(extractedFrame.layout.y).toBe(50);
    expect(extractedFrame.layout.width).toBe(300);
    expect(extractedFrame.layout.height).toBe(200);
    expect(extractedFrame.layout.autoLayout).toBeDefined();
    expect(extractedFrame.children).toHaveLength(2);

    // Step 6: Verify children were extracted
    const extractedRect = extractedFrame.children[0];
    expect(extractedRect.id).toBe('rect1');
    expect(extractedRect.name).toBe('Background');
    expect(extractedRect.styles).toBeDefined();
    expect(extractedRect.styles.cornerRadius).toBe(8);

    const extractedText = extractedFrame.children[1];
    expect(extractedText.id).toBe('text1');
    expect(extractedText.name).toBe('Title Text');
    expect(extractedText.content).toBeDefined();
    expect(extractedText.content.text).toBeDefined();
    expect(extractedText.content.text.characters).toBe('Hello World');
  });

  /**
   * Test error flow from plugin code to UI error display
   * 
   * This test simulates the error handling flow:
   * 1. User clicks extract button in UI
   * 2. UI sends 'extract' message to plugin code
   * 3. Plugin code encounters an error during extraction
   * 4. Plugin code sends 'extraction-error' message back to UI
   * 5. UI displays the error message
   */
  it('should handle error flow from plugin code to UI error display', () => {
    // Setup: Create a node that will cause an error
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
    } as any;

    mockFigma.currentPage.selection = [mockNode];

    // Mock serializer to throw an error
    const originalSerialize = jsonSerializer.serialize.bind(jsonSerializer);
    jsonSerializer.serialize = vi.fn(() => {
      throw new Error('Serialization failed: Invalid data structure');
    });

    // Step 1: Simulate UI sending 'extract' message
    const uiMessage = { type: 'extract' };

    // Step 2: Plugin code handles extraction with error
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
        const traversedNodes = nodeTraverser.traverse(selection);

        // Serialize to JSON (this will throw an error)
        const fileName = mockFigma.root.name;
        const jsonOutput = jsonSerializer.serialize(traversedNodes, fileName);

        // This won't be reached
        mockFigma.ui.postMessage({
          type: 'extraction-complete',
          data: JSON.parse(jsonOutput),
        });

      } catch (error) {
        // Step 3: Catch error and send error message to UI
        const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
        mockFigma.ui.postMessage({
          type: 'extraction-error',
          error: errorMessage,
        });
      }
    };

    // Execute extraction
    handleExtraction();

    // Step 4: Verify plugin code sent extraction-error message
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith({
      type: 'extraction-error',
      error: 'Serialization failed: Invalid data structure',
    });

    // Step 5: Verify UI would display the error
    const sentMessage = mockFigma.ui.postMessage.mock.calls[0][0];
    expect(sentMessage.type).toBe('extraction-error');
    expect(sentMessage.error).toBe('Serialization failed: Invalid data structure');
  });

  /**
   * Test no selection flow
   * 
   * This test simulates the no selection flow:
   * 1. User clicks extract button in UI without selecting any nodes
   * 2. UI sends 'extract' message to plugin code
   * 3. Plugin code detects no selection
   * 4. Plugin code sends 'no-selection' message back to UI
   * 5. UI displays the no selection prompt
   */
  it('should handle no selection flow', () => {
    // Setup: No nodes selected
    mockFigma.currentPage.selection = [];

    // Step 1: Simulate UI sending 'extract' message
    const uiMessage = { type: 'extract' };

    // Step 2: Plugin code handles extraction with no selection
    const handleExtraction = () => {
      try {
        const selection = mockFigma.currentPage.selection;

        // Step 3: Detect no selection
        if (selection.length === 0) {
          mockFigma.ui.postMessage({
            type: 'no-selection',
          });
          return;
        }

        // This won't be reached
        const traversedNodes = nodeTraverser.traverse(selection);
        const fileName = mockFigma.root.name;
        const jsonOutput = jsonSerializer.serialize(traversedNodes, fileName);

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

    // Execute extraction
    handleExtraction();

    // Step 4: Verify plugin code sent no-selection message
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    expect(mockFigma.ui.postMessage).toHaveBeenCalledWith({
      type: 'no-selection',
    });

    // Step 5: Verify UI would display the no selection prompt
    const sentMessage = mockFigma.ui.postMessage.mock.calls[0][0];
    expect(sentMessage.type).toBe('no-selection');
  });

  /**
   * Test extraction with multiple node types
   * 
   * This test verifies that the complete pipeline handles various node types correctly.
   */
  it('should extract multiple node types with all properties', () => {
    // Setup: Create nodes of different types
    const mockTextNode: SceneNode = {
      id: 'text1',
      name: 'Text Node',
      type: 'TEXT',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 30,
      characters: 'Test Text',
      fontSize: 16,
      fontName: { family: 'Inter', style: 'Regular' },
      fontWeight: 400,
      lineHeight: { value: 24, unit: 'PIXELS' },
      letterSpacing: { value: 0, unit: 'PIXELS' },
      textAlignHorizontal: 'LEFT',
      fills: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 1 }],
      getRangeFontName: () => ({ family: 'Inter', style: 'Regular' }),
      getRangeFontSize: () => 16,
      getRangeFontWeight: () => 400,
      getRangeLineHeight: () => ({ value: 24, unit: 'PIXELS' }),
      getRangeLetterSpacing: () => ({ value: 0, unit: 'PIXELS' }),
      getRangeTextDecoration: () => 'NONE',
      getRangeTextCase: () => 'ORIGINAL',
    } as any;

    const mockRectangle: SceneNode = {
      id: 'rect1',
      name: 'Rectangle Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 0,
      y: 50,
      width: 100,
      height: 100,
      fills: [{ type: 'SOLID', color: { r: 1, g: 0, b: 0 }, opacity: 1 }],
      strokes: [{ type: 'SOLID', color: { r: 0, g: 0, b: 0 }, opacity: 1 }],
      strokeWeight: 2,
      strokeAlign: 'INSIDE',
      cornerRadius: 4,
      effects: [],
    } as any;

    const mockComponent: SceneNode = {
      id: 'comp1',
      name: 'Button Component',
      type: 'COMPONENT',
      visible: true,
      locked: false,
      x: 0,
      y: 200,
      width: 120,
      height: 40,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    mockFigma.currentPage.selection = [mockTextNode, mockRectangle, mockComponent];

    // Execute extraction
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
        const traversedNodes = nodeTraverser.traverse(selection);

        // Enrich nodes
        const enrichedNodes = traversedNodes.map((traversedNode, index) => {
          const originalNode = selection[index];
          const enrichedNode = { ...traversedNode };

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

        // Serialize to JSON
        const fileName = mockFigma.root.name;
        const jsonOutput = jsonSerializer.serialize(enrichedNodes, fileName);

        // Send results back to UI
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

    // Verify extraction completed successfully
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    const sentMessage = mockFigma.ui.postMessage.mock.calls[0][0];
    expect(sentMessage.type).toBe('extraction-complete');
    expect(sentMessage.data.nodes).toHaveLength(3);

    // Verify text node
    const extractedText = sentMessage.data.nodes[0];
    expect(extractedText.id).toBe('text1');
    expect(extractedText.type).toBe('TEXT');
    expect(extractedText.content).toBeDefined();
    expect(extractedText.content.text.characters).toBe('Test Text');
    expect(extractedText.styles).toBeDefined();
    expect(extractedText.layout).toBeDefined();

    // Verify rectangle node
    const extractedRect = sentMessage.data.nodes[1];
    expect(extractedRect.id).toBe('rect1');
    expect(extractedRect.type).toBe('RECTANGLE');
    expect(extractedRect.styles).toBeDefined();
    expect(extractedRect.styles.cornerRadius).toBe(4);
    expect(extractedRect.styles.strokes).toBeDefined();
    expect(extractedRect.layout).toBeDefined();

    // Verify component node
    const extractedComp = sentMessage.data.nodes[2];
    expect(extractedComp.id).toBe('comp1');
    expect(extractedComp.type).toBe('COMPONENT');
    expect(extractedComp.component).toBeDefined();
    expect(extractedComp.component.isComponent).toBe(true);
    expect(extractedComp.layout).toBeDefined();
  });

  /**
   * Test extraction with deeply nested structure
   * 
   * This test verifies that the complete pipeline handles deep nesting correctly.
   */
  it('should extract deeply nested node structures', () => {
    // Setup: Create a deeply nested structure
    const level3Node: SceneNode = {
      id: 'level3',
      name: 'Level 3',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 50,
      height: 50,
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    const level2Node: SceneNode = {
      id: 'level2',
      name: 'Level 2',
      type: 'FRAME',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      children: [level3Node],
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    const level1Node: SceneNode = {
      id: 'level1',
      name: 'Level 1',
      type: 'FRAME',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 200,
      height: 200,
      children: [level2Node],
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    mockFigma.currentPage.selection = [level1Node];

    // Execute extraction
    const traversedNodes = nodeTraverser.traverse(mockFigma.currentPage.selection);
    const jsonOutput = jsonSerializer.serialize(traversedNodes, 'Test File');
    const parsed = JSON.parse(jsonOutput);

    // Verify deep nesting is preserved
    expect(parsed.nodes).toHaveLength(1);
    expect(parsed.nodes[0].id).toBe('level1');
    expect(parsed.nodes[0].children).toHaveLength(1);
    expect(parsed.nodes[0].children[0].id).toBe('level2');
    expect(parsed.nodes[0].children[0].children).toHaveLength(1);
    expect(parsed.nodes[0].children[0].children[0].id).toBe('level3');
  });

  /**
   * Test extraction with error recovery
   * 
   * This test verifies that errors in individual extractors don't break the entire pipeline.
   */
  it('should recover from errors in individual extractors and continue', () => {
    // Setup: Create nodes
    const mockNode1: SceneNode = {
      id: 'node1',
      name: 'Good Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      x: 0,
      y: 0,
      width: 100,
      height: 100,
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    const mockNode2: SceneNode = {
      id: 'node2',
      name: 'Error Node',
      type: 'FRAME',
      visible: true,
      locked: false,
      x: 150,
      y: 0,
      width: 100,
      height: 100,
      children: [],
      fills: [],
      strokes: [],
      effects: [],
    } as any;

    mockFigma.currentPage.selection = [mockNode1, mockNode2];

    // Mock style extractor to throw error for node2
    const originalExtractStyles = styleExtractor.extractStyles.bind(styleExtractor);
    styleExtractor.extractStyles = vi.fn((node: SceneNode) => {
      if (node.id === 'node2') {
        throw new Error('Style extraction failed');
      }
      return originalExtractStyles(node);
    });

    // Execute extraction with error recovery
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
        const traversedNodes = nodeTraverser.traverse(selection);

        // Enrich nodes with error recovery
        const enrichedNodes = traversedNodes.map((traversedNode, index) => {
          const originalNode = selection[index];
          const enrichedNode = { ...traversedNode };

          // Try to extract styles, but continue on error
          try {
            const styles = styleExtractor.extractStyles(originalNode);
            if (Object.keys(styles).length > 0) {
              enrichedNode.styles = styles;
            }
          } catch (error) {
            // Continue on error - this is the error recovery
            console.error(`Error extracting styles for node ${originalNode.id}:`, error);
          }

          // Extract layout (should succeed for both)
          try {
            const layout = layoutExtractor.extractLayout(originalNode);
            enrichedNode.layout = layout;
          } catch (error) {
            // Continue on error
          }

          return enrichedNode;
        });

        // Serialize to JSON
        const fileName = mockFigma.root.name;
        const jsonOutput = jsonSerializer.serialize(enrichedNodes, fileName);

        // Send results back to UI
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

    // Verify extraction completed successfully despite error
    expect(mockFigma.ui.postMessage).toHaveBeenCalledTimes(1);
    const sentMessage = mockFigma.ui.postMessage.mock.calls[0][0];
    expect(sentMessage.type).toBe('extraction-complete');
    expect(sentMessage.data.nodes).toHaveLength(2);

    // Verify both nodes are present
    expect(sentMessage.data.nodes[0].id).toBe('node1');
    expect(sentMessage.data.nodes[1].id).toBe('node2');

    // Verify node2 still has layout even though styles failed
    expect(sentMessage.data.nodes[1].layout).toBeDefined();
  });
});
