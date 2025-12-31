import {
  ContentProperties,
  TextContent,
  ImageContent,
  VectorContent,
  TypographyProperty,
} from '../types';

/**
 * ContentExtractor is responsible for extracting content from Figma nodes.
 * This includes text content with mixed styles, image references, and vector data.
 */
export class ContentExtractor {
  /**
   * Extract content properties from a Figma node.
   * @param node - Figma SceneNode to extract content from
   * @returns ContentProperties object if node has content, null otherwise
   */
  extractContent(node: SceneNode): ContentProperties | null {
    const content: ContentProperties = {};
    let hasContent = false;

    // Extract text content
    if (node.type === 'TEXT') {
      content.text = this.extractTextContent(node as TextNode);
      hasContent = true;
    }

    // Extract image content
    if (this.hasImageFill(node)) {
      const imageContent = this.extractImageContent(node);
      if (imageContent) {
        content.image = imageContent;
        hasContent = true;
      }
    }

    // Extract vector content
    if (this.isVectorNode(node)) {
      const vectorContent = this.extractVectorContent(node);
      if (vectorContent) {
        content.vector = vectorContent;
        hasContent = true;
      }
    }

    return hasContent ? content : null;
  }

  /**
   * Extract text content with complete characters and mixed style ranges.
   * @param node - Figma TextNode
   * @returns TextContent object with characters and style ranges
   */
  private extractTextContent(node: TextNode): TextContent {
    const textContent: TextContent = {
      characters: node.characters,
    };

    // Extract mixed text style ranges
    const styleRanges = this.extractStyleRanges(node);
    if (styleRanges.length > 0) {
      textContent.styleRanges = styleRanges;
    }

    return textContent;
  }

  /**
   * Extract style ranges for mixed text styles.
   * @param node - Figma TextNode
   * @returns Array of style ranges with positions and formatting
   */
  private extractStyleRanges(node: TextNode): Array<{
    start: number;
    end: number;
    style: TypographyProperty;
  }> {
    const ranges: Array<{
      start: number;
      end: number;
      style: TypographyProperty;
    }> = [];

    const textLength = node.characters.length;
    
    // If text is empty, return empty array
    if (textLength === 0) {
      return ranges;
    }

    // Check if any text properties are mixed
    const hasMixedStyles = 
      this.isMixed(node.fontName) ||
      this.isMixed(node.fontSize) ||
      this.isMixed(node.fontWeight) ||
      this.isMixed(node.textDecoration) ||
      this.isMixed(node.textCase);

    if (!hasMixedStyles) {
      // No mixed styles, return empty array (uniform styling handled elsewhere)
      return ranges;
    }

    // Extract style ranges by sampling each character
    let currentStart = 0;
    let currentStyle = this.getStyleAtPosition(node, 0);

    for (let i = 1; i <= textLength; i++) {
      const style = i < textLength ? this.getStyleAtPosition(node, i) : null;
      
      // Check if style changed or we reached the end
      if (i === textLength || !this.stylesEqual(currentStyle, style!)) {
        ranges.push({
          start: currentStart,
          end: i,
          style: currentStyle,
        });
        
        if (i < textLength) {
          currentStart = i;
          currentStyle = style!;
        }
      }
    }

    return ranges;
  }

  /**
   * Get typography style at a specific character position.
   * @param node - Figma TextNode
   * @param position - Character position
   * @returns TypographyProperty for that position
   */
  private getStyleAtPosition(node: TextNode, position: number): TypographyProperty {
    const fontName = node.getRangeFontName(position, position + 1) as FontName;
    const fontSize = node.getRangeFontSize(position, position + 1) as number;
    const fontWeight = node.getRangeFontWeight(position, position + 1) as number;
    const lineHeight = node.getRangeLineHeight(position, position + 1) as LineHeight;
    const letterSpacing = node.getRangeLetterSpacing(position, position + 1) as LetterSpacing;
    const textAlignHorizontal = node.textAlignHorizontal;
    const textDecoration = node.getRangeTextDecoration(position, position + 1) as TextDecoration;
    const textCase = node.getRangeTextCase(position, position + 1) as TextCase;

    return {
      fontFamily: fontName.family,
      fontSize: fontSize,
      fontWeight: fontWeight,
      lineHeight: this.formatLineHeight(lineHeight),
      letterSpacing: this.formatLetterSpacing(letterSpacing),
      textAlign: textAlignHorizontal.toLowerCase(),
      textDecoration: textDecoration,
      textTransform: this.mapTextCase(textCase),
    };
  }

  /**
   * Compare two typography styles for equality.
   * @param style1 - First TypographyProperty
   * @param style2 - Second TypographyProperty
   * @returns true if styles are equal
   */
  private stylesEqual(style1: TypographyProperty, style2: TypographyProperty): boolean {
    return (
      style1.fontFamily === style2.fontFamily &&
      style1.fontSize === style2.fontSize &&
      style1.fontWeight === style2.fontWeight &&
      style1.textDecoration === style2.textDecoration &&
      style1.textTransform === style2.textTransform
    );
  }

  /**
   * Extract image content from a node with image fills.
   * @param node - Figma SceneNode with image fills
   * @returns ImageContent object with image reference and scale mode
   */
  private extractImageContent(node: SceneNode): ImageContent | null {
    if (!('fills' in node) || this.isMixed(node.fills)) {
      return null;
    }

    const fills = node.fills as readonly Paint[];
    const imageFill = fills.find(fill => fill.type === 'IMAGE' && fill.visible !== false);

    if (!imageFill || imageFill.type !== 'IMAGE') {
      return null;
    }

    return {
      imageRef: imageFill.imageHash || 'unknown',
      scaleMode: this.mapScaleMode(imageFill.scaleMode),
    };
  }

  /**
   * Extract vector/SVG data from a vector node.
   * @param node - Figma vector node
   * @returns VectorContent object with SVG data
   */
  private extractVectorContent(node: SceneNode): VectorContent | null {
    // For vector nodes, we can export as SVG
    // Note: In actual Figma plugin, we would use node.exportAsync()
    // For now, we'll capture basic vector information
    
    const vectorContent: VectorContent = {};

    // Capture vector network data if available
    if ('vectorNetwork' in node) {
      // Store a simplified representation
      vectorContent.vectorPaths = 'vector-data-present';
    }

    // In a real implementation, we would export SVG:
    // const svgData = await node.exportAsync({ format: 'SVG_STRING' });
    // vectorContent.svgData = svgData;

    return Object.keys(vectorContent).length > 0 ? vectorContent : null;
  }

  /**
   * Check if a node has image fills.
   * @param node - Figma SceneNode
   * @returns true if node has image fills
   */
  private hasImageFill(node: SceneNode): boolean {
    if (!('fills' in node) || this.isMixed(node.fills)) {
      return false;
    }

    const fills = node.fills as readonly Paint[];
    return fills.some(fill => fill.type === 'IMAGE' && fill.visible !== false);
  }

  /**
   * Check if a node is a vector node.
   * @param node - Figma SceneNode
   * @returns true if node is a vector type
   */
  private isVectorNode(node: SceneNode): boolean {
    return (
      node.type === 'VECTOR' ||
      node.type === 'STAR' ||
      node.type === 'LINE' ||
      node.type === 'ELLIPSE' ||
      node.type === 'POLYGON' ||
      node.type === 'RECTANGLE' ||
      node.type === 'BOOLEAN_OPERATION'
    );
  }

  /**
   * Map Figma scale mode to our format.
   * @param scaleMode - Figma scale mode
   * @returns Mapped scale mode
   */
  private mapScaleMode(scaleMode: string): 'fill' | 'fit' | 'crop' | 'tile' {
    switch (scaleMode) {
      case 'FILL':
        return 'fill';
      case 'FIT':
        return 'fit';
      case 'CROP':
        return 'crop';
      case 'TILE':
        return 'tile';
      default:
        return 'fill';
    }
  }

  /**
   * Check if a value is the Figma mixed symbol.
   */
  private isMixed(value: any): boolean {
    // In test environment, figma might not be defined
    if (typeof figma === 'undefined') {
      return false;
    }
    return value === figma.mixed;
  }

  /**
   * Format line height for CSS.
   */
  private formatLineHeight(lineHeight: LineHeight): number | string {
    if (lineHeight.unit === 'PIXELS') {
      return lineHeight.value;
    } else if (lineHeight.unit === 'PERCENT') {
      return `${lineHeight.value}%`;
    }
    return 'auto';
  }

  /**
   * Format letter spacing for CSS.
   */
  private formatLetterSpacing(letterSpacing: LetterSpacing): number {
    if (letterSpacing.unit === 'PIXELS') {
      return letterSpacing.value;
    } else if (letterSpacing.unit === 'PERCENT') {
      // Convert percent to em (approximate)
      return letterSpacing.value / 100;
    }
    return 0;
  }

  /**
   * Map Figma text case to CSS text-transform.
   */
  private mapTextCase(textCase: string): string {
    if (textCase === 'UPPER') return 'uppercase';
    if (textCase === 'LOWER') return 'lowercase';
    if (textCase === 'TITLE') return 'capitalize';
    return 'none';
  }
}
