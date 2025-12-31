import {
  LayoutProperties,
  ConstraintProperties,
  AutoLayoutProperties,
} from '../types';

/**
 * LayoutExtractor is responsible for extracting layout properties from Figma nodes.
 * This includes position, dimensions, auto-layout properties, constraints, and z-index.
 */
export class LayoutExtractor {
  /**
   * Extract all layout properties from a Figma node.
   * @param node - Figma SceneNode to extract layout from
   * @returns LayoutProperties object with all applicable layout information
   */
  extractLayout(node: SceneNode): LayoutProperties {
    const layout: LayoutProperties = {
      x: 0,
      y: 0,
      width: 0,
      height: 0,
    };

    // Extract position (x, y)
    if ('x' in node && 'y' in node) {
      layout.x = node.x;
      layout.y = node.y;
    }

    // Extract dimensions (width, height)
    if ('width' in node && 'height' in node) {
      layout.width = node.width;
      layout.height = node.height;
    }

    // Extract constraints
    if ('constraints' in node && node.constraints) {
      layout.constraints = this.extractConstraints(node.constraints);
    }

    // Extract auto-layout properties
    if (this.hasAutoLayout(node)) {
      layout.autoLayout = this.extractAutoLayout(node as FrameNode);
    }

    // Extract z-index (layer order)
    if (node.parent && 'children' in node.parent) {
      layout.zIndex = this.extractZIndex(node);
    }

    return layout;
  }

  /**
   * Extract constraint properties from a node.
   * @param constraints - Figma Constraints object
   * @returns ConstraintProperties object
   */
  private extractConstraints(constraints: Constraints): ConstraintProperties {
    return {
      horizontal: this.mapHorizontalConstraint(constraints.horizontal),
      vertical: this.mapVerticalConstraint(constraints.vertical),
    };
  }

  /**
   * Extract auto-layout properties from a frame node.
   * @param node - Figma FrameNode with auto-layout
   * @returns AutoLayoutProperties object
   */
  private extractAutoLayout(node: FrameNode): AutoLayoutProperties {
    return {
      mode: this.mapLayoutMode(node.layoutMode),
      spacing: this.sanitizeNumber(node.itemSpacing),
      padding: {
        top: this.sanitizeNumber(node.paddingTop),
        right: this.sanitizeNumber(node.paddingRight),
        bottom: this.sanitizeNumber(node.paddingBottom),
        left: this.sanitizeNumber(node.paddingLeft),
      },
      primaryAlign: this.mapPrimaryAlign(node.primaryAxisAlignItems),
      counterAlign: this.mapCounterAlign(node.counterAxisAlignItems),
    };
  }

  /**
   * Sanitize a number value, converting NaN and undefined to 0.
   * @param value - Number value to sanitize
   * @returns Sanitized number (0 if NaN or undefined)
   */
  private sanitizeNumber(value: number | undefined): number {
    if (value === undefined || isNaN(value)) {
      return 0;
    }
    return value;
  }

  /**
   * Extract z-index (layer order) from a node's position in parent's children array.
   * @param node - Figma SceneNode
   * @returns z-index value (0-based from bottom to top)
   */
  private extractZIndex(node: SceneNode): number {
    if (!node.parent || !('children' in node.parent)) {
      return 0;
    }

    const parent = node.parent as ChildrenMixin;
    const index = parent.children.indexOf(node);
    
    // Return the index (0 is bottom, higher numbers are on top)
    return index >= 0 ? index : 0;
  }

  /**
   * Check if a node has auto-layout enabled.
   * @param node - Figma SceneNode
   * @returns true if node has auto-layout
   */
  private hasAutoLayout(node: SceneNode): boolean {
    return (
      'layoutMode' in node &&
      node.layoutMode !== 'NONE'
    );
  }

  /**
   * Map Figma horizontal constraint to our format.
   */
  private mapHorizontalConstraint(constraint: string): 'left' | 'right' | 'center' | 'left-right' | 'scale' {
    switch (constraint) {
      case 'LEFT':
        return 'left';
      case 'RIGHT':
        return 'right';
      case 'CENTER':
        return 'center';
      case 'LEFT_RIGHT':
        return 'left-right';
      case 'SCALE':
        return 'scale';
      default:
        return 'left';
    }
  }

  /**
   * Map Figma vertical constraint to our format.
   */
  private mapVerticalConstraint(constraint: string): 'top' | 'bottom' | 'center' | 'top-bottom' | 'scale' {
    switch (constraint) {
      case 'TOP':
        return 'top';
      case 'BOTTOM':
        return 'bottom';
      case 'CENTER':
        return 'center';
      case 'TOP_BOTTOM':
        return 'top-bottom';
      case 'SCALE':
        return 'scale';
      default:
        return 'top';
    }
  }

  /**
   * Map Figma layout mode to our format.
   */
  private mapLayoutMode(mode: string): 'horizontal' | 'vertical' | 'wrap' {
    switch (mode) {
      case 'HORIZONTAL':
        return 'horizontal';
      case 'VERTICAL':
        return 'vertical';
      default:
        return 'horizontal';
    }
  }

  /**
   * Map Figma primary axis alignment to our format.
   */
  private mapPrimaryAlign(align: string): 'min' | 'center' | 'max' | 'space-between' {
    switch (align) {
      case 'MIN':
        return 'min';
      case 'CENTER':
        return 'center';
      case 'MAX':
        return 'max';
      case 'SPACE_BETWEEN':
        return 'space-between';
      default:
        return 'min';
    }
  }

  /**
   * Map Figma counter axis alignment to our format.
   */
  private mapCounterAlign(align: string): 'min' | 'center' | 'max' {
    switch (align) {
      case 'MIN':
        return 'min';
      case 'CENTER':
        return 'center';
      case 'MAX':
        return 'max';
      default:
        return 'min';
    }
  }
}
