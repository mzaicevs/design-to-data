import { ExtractedNode } from '../types';

/**
 * NodeTraverser is responsible for recursively traversing Figma node trees
 * and building a hierarchical structure of extracted nodes.
 */
export class NodeTraverser {
  /**
   * Traverse the given Figma nodes and extract their information recursively.
   * @param nodes - Array of Figma SceneNode objects to traverse
   * @returns Array of ExtractedNode objects with hierarchical structure
   */
  traverse(nodes: readonly SceneNode[]): ExtractedNode[] {
    return nodes.map(node => this.traverseNode(node));
  }

  /**
   * Recursively traverse a single node and its children.
   * @param node - Figma SceneNode to traverse
   * @returns ExtractedNode with all descendants
   */
  private traverseNode(node: SceneNode): ExtractedNode {
    // Extract basic node information
    const extractedNode: ExtractedNode = {
      id: node.id,
      name: node.name,
      type: node.type,
      visible: node.visible !== undefined ? node.visible : true,
      locked: node.locked !== undefined ? node.locked : false,
    };

    // Recursively traverse children if the node has them
    if ('children' in node && node.children) {
      extractedNode.children = node.children.map(child => this.traverseNode(child));
    }

    return extractedNode;
  }
}
