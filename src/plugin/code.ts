// Main plugin code entry point
// This file orchestrates the extraction pipeline and handles UI communication

import { NodeTraverser } from './node-traverser';
import { StyleExtractor } from './style-extractor';
import { LayoutExtractor } from './layout-extractor';
import { ComponentAnalyzer } from './component-analyzer';
import { ContentExtractor } from './content-extractor';
import { JSONSerializer } from './json-serializer';
import { ExtractedNode, PluginUIMessage, PluginCodeMessage } from '../types';

// Initialize extractor components
const nodeTraverser = new NodeTraverser();
const styleExtractor = new StyleExtractor();
const layoutExtractor = new LayoutExtractor();
const componentAnalyzer = new ComponentAnalyzer();
const contentExtractor = new ContentExtractor();
const jsonSerializer = new JSONSerializer('1.0.0');

console.log('Figma Extractor Plugin loaded');

// Show the plugin UI
figma.showUI(__html__, { width: 400, height: 500 });

// Handle messages from the UI
figma.ui.onmessage = (msg: PluginUIMessage) => {
  console.log('Message received from UI:', msg);
  if (msg.type === 'extract') {
    console.log('Starting extraction...');
    handleExtraction();
  } else {
    console.log('Unknown message type:', msg.type);
  }
};

/**
 * Main extraction handler that orchestrates the entire extraction pipeline.
 * Implements error recovery to continue processing even if individual nodes fail.
 */
async function handleExtraction() {
  console.log('handleExtraction called');
  try {
    // Get current selection from Figma API
    const selection = figma.currentPage.selection;
    console.log('Selection:', selection, 'Length:', selection.length);

    // Check if any nodes are selected
    if (selection.length === 0) {
      console.log('No selection - sending no-selection message');
      const message: PluginCodeMessage = {
        type: 'no-selection',
      };
      figma.ui.postMessage(message);
      return;
    }

    console.log('Extracting nodes...');
    // Orchestrate extraction pipeline: traverse → extract properties → serialize
    const extractedNodes = extractNodes(selection);
    console.log('Extracted nodes:', extractedNodes);

    // Serialize to JSON
    const fileName = figma.root.name;
    console.log('File name:', fileName);
    const jsonOutput = jsonSerializer.serialize(extractedNodes, fileName);
    console.log('JSON output length:', jsonOutput.length);

    // Send results back to UI
    const message: PluginCodeMessage = {
      type: 'extraction-complete',
      data: JSON.parse(jsonOutput),
    };
    console.log('Sending extraction-complete message');
    figma.ui.postMessage(message);

  } catch (error) {
    console.error('Error during extraction:', error);
    // Handle extraction errors
    const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
    const message: PluginCodeMessage = {
      type: 'extraction-error',
      error: errorMessage,
    };
    figma.ui.postMessage(message);
  }
}

/**
 * Extract nodes with error recovery.
 * If a node causes an error, log it and continue with remaining nodes.
 * 
 * @param nodes - Array of Figma SceneNode objects to extract
 * @returns Array of ExtractedNode objects
 */
function extractNodes(nodes: readonly SceneNode[]): ExtractedNode[] {
  // First, traverse the node tree to build hierarchical structure
  const traversedNodes = nodeTraverser.traverse(nodes);

  // Then, enrich each node with extracted properties
  return traversedNodes.map(node => enrichNode(node, findOriginalNode(nodes, node.id)));
}

/**
 * Enrich a traversed node with extracted properties (styles, layout, content, component).
 * Implements error recovery - if extraction fails for a property, continue with others.
 * 
 * @param traversedNode - The basic node structure from traversal
 * @param originalNode - The original Figma SceneNode
 * @returns Enriched ExtractedNode with all properties
 */
function enrichNode(traversedNode: ExtractedNode, originalNode: SceneNode | null): ExtractedNode {
  if (!originalNode) {
    return traversedNode;
  }

  const enrichedNode = { ...traversedNode };

  // Extract styles with error recovery
  try {
    const styles = styleExtractor.extractStyles(originalNode);
    if (Object.keys(styles).length > 0) {
      enrichedNode.styles = styles;
    }
  } catch (error) {
    console.error(`Error extracting styles for node ${originalNode.id}:`, error);
  }

  // Extract layout with error recovery
  try {
    const layout = layoutExtractor.extractLayout(originalNode);
    enrichedNode.layout = layout;
  } catch (error) {
    console.error(`Error extracting layout for node ${originalNode.id}:`, error);
  }

  // Extract content with error recovery
  try {
    const content = contentExtractor.extractContent(originalNode);
    if (content) {
      enrichedNode.content = content;
    }
  } catch (error) {
    console.error(`Error extracting content for node ${originalNode.id}:`, error);
  }

  // Analyze component properties with error recovery
  try {
    const component = componentAnalyzer.analyzeComponent(originalNode);
    if (component) {
      enrichedNode.component = component;
    }
  } catch (error) {
    console.error(`Error analyzing component for node ${originalNode.id}:`, error);
  }

  // Recursively enrich children
  if (enrichedNode.children && 'children' in originalNode) {
    enrichedNode.children = enrichedNode.children.map(child =>
      enrichNode(child, findOriginalNode(originalNode.children as readonly SceneNode[], child.id))
    );
  }

  return enrichedNode;
}

/**
 * Find the original Figma node by ID from a list of nodes.
 * 
 * @param nodes - Array of Figma SceneNode objects
 * @param id - Node ID to find
 * @returns The matching SceneNode or null if not found
 */
function findOriginalNode(nodes: readonly SceneNode[], id: string): SceneNode | null {
  for (const node of nodes) {
    if (node.id === id) {
      return node;
    }
    if ('children' in node) {
      const found = findOriginalNode(node.children, id);
      if (found) {
        return found;
      }
    }
  }
  return null;
}
