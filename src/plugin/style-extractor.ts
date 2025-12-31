import {
  StyleProperties,
  FillProperty,
  StrokeProperty,
  EffectProperty,
  TypographyProperty,
} from '../types';

/**
 * StyleExtractor is responsible for extracting visual styling properties from Figma nodes.
 * This includes fills, strokes, effects, typography, and corner radius.
 */
export class StyleExtractor {
  /**
   * Extract all style properties from a Figma node.
   * @param node - Figma SceneNode to extract styles from
   * @returns StyleProperties object with all applicable style information
   */
  extractStyles(node: SceneNode): StyleProperties {
    const styles: StyleProperties = {};

    // Extract fills
    if ('fills' in node && this.isNotMixed(node.fills)) {
      styles.fills = this.extractFills(node.fills as readonly Paint[]);
    }

    // Extract strokes
    if ('strokes' in node && this.isNotMixed(node.strokes)) {
      styles.strokes = this.extractStrokes(node);
    }

    // Extract effects
    if ('effects' in node && this.isNotMixed(node.effects)) {
      styles.effects = this.extractEffects(node.effects as readonly Effect[]);
    }

    // Extract corner radius
    if ('cornerRadius' in node || 'topLeftRadius' in node) {
      styles.cornerRadius = this.extractCornerRadius(node);
    }

    // Extract opacity
    if ('opacity' in node && node.opacity !== undefined) {
      styles.opacity = node.opacity;
    }

    // Extract typography for text nodes
    if (node.type === 'TEXT') {
      styles.typography = this.extractTypography(node as TextNode);
    }

    return styles;
  }

  /**
   * Extract fill properties from a node.
   * @param fills - Array of Figma Paint objects
   * @returns Array of FillProperty objects
   */
  private extractFills(fills: readonly Paint[]): FillProperty[] {
    return fills
      .filter(fill => fill.visible !== false)
      .map(fill => {
        const fillProp: FillProperty = {
          type: this.mapFillType(fill.type),
          opacity: fill.opacity,
          blendMode: fill.blendMode,
        };

        if (fill.type === 'SOLID') {
          fillProp.color = this.rgbToHex(fill.color, fill.opacity);
        } else if (fill.type === 'GRADIENT_LINEAR' || fill.type === 'GRADIENT_RADIAL' || fill.type === 'GRADIENT_ANGULAR' || fill.type === 'GRADIENT_DIAMOND') {
          fillProp.type = 'gradient';
          // Store gradient information as a string representation
          fillProp.color = `gradient(${fill.type})`;
        } else if (fill.type === 'IMAGE') {
          fillProp.type = 'image';
          fillProp.color = fill.imageHash || 'image';
        }

        return fillProp;
      });
  }

  /**
   * Extract stroke properties from a node.
   * @param node - Figma node with stroke properties
   * @returns Array of StrokeProperty objects
   */
  private extractStrokes(node: MinimalStrokesMixin & SceneNode): StrokeProperty[] {
    const strokes = node.strokes as readonly Paint[];
    if (!strokes || !this.isNotMixed(strokes)) {
      return [];
    }

    return strokes
      .filter(stroke => stroke.visible !== false && stroke.type === 'SOLID')
      .map(stroke => {
        const solidStroke = stroke as SolidPaint;
        const strokeProp: StrokeProperty = {
          color: this.rgbToHex(solidStroke.color, solidStroke.opacity),
          weight: 'strokeWeight' in node ? (node.strokeWeight as number) : 1,
          align: this.mapStrokeAlign('strokeAlign' in node ? node.strokeAlign : 'INSIDE'),
        };

        // Extract dash pattern if available
        if ('dashPattern' in node && node.dashPattern && node.dashPattern.length > 0) {
          strokeProp.dashPattern = [...node.dashPattern];
        }

        return strokeProp;
      });
  }

  /**
   * Extract effect properties (shadows, blur) from a node.
   * @param effects - Array of Figma Effect objects
   * @returns Array of EffectProperty objects
   */
  private extractEffects(effects: readonly Effect[]): EffectProperty[] {
    return effects
      .filter(effect => effect.visible !== false)
      .map(effect => {
        const effectProp: EffectProperty = {
          type: this.mapEffectType(effect.type),
          radius: 'radius' in effect ? effect.radius : 0,
        };

        if ((effect.type === 'DROP_SHADOW' || effect.type === 'INNER_SHADOW') && 'color' in effect) {
          effectProp.color = this.rgbToHex(effect.color, effect.color.a);
          effectProp.offset = { x: effect.offset.x, y: effect.offset.y };
          effectProp.spread = effect.spread;
        }

        return effectProp;
      });
  }

  /**
   * Extract corner radius from a node.
   * @param node - Figma node with corner radius
   * @returns Corner radius as number or array of numbers
   */
  private extractCornerRadius(node: any): number | number[] {
    // Check for individual corner radii first
    if ('topLeftRadius' in node && 'topRightRadius' in node && 'bottomRightRadius' in node && 'bottomLeftRadius' in node) {
      const radii = [
        node.topLeftRadius,
        node.topRightRadius,
        node.bottomRightRadius,
        node.bottomLeftRadius,
      ];
      
      // If all radii are the same, return a single number
      if (radii.every(r => r === radii[0])) {
        return radii[0];
      }
      
      return radii;
    }

    // Fall back to uniform corner radius
    if ('cornerRadius' in node && typeof node.cornerRadius === 'number') {
      return node.cornerRadius;
    }

    return 0;
  }

  /**
   * Extract typography properties from a text node.
   * @param node - Figma TextNode
   * @returns TypographyProperty object
   */
  private extractTypography(node: TextNode): TypographyProperty {
    // Handle mixed text styles by using the first character's style
    const fontName = this.isNotMixed(node.fontName) ? (node.fontName as FontName) : { family: 'Mixed', style: 'Regular' };
    const fontSize = this.isNotMixed(node.fontSize) ? node.fontSize : 16;
    const fontWeight = this.isNotMixed(node.fontWeight) ? node.fontWeight : 400;
    const lineHeight = this.isNotMixed(node.lineHeight) ? (node.lineHeight as LineHeight) : { value: 1.2, unit: 'AUTO' as const };
    const letterSpacing = this.isNotMixed(node.letterSpacing) ? (node.letterSpacing as LetterSpacing) : { value: 0, unit: 'PIXELS' as const };
    const textAlignHorizontal = this.isNotMixed(node.textAlignHorizontal) ? node.textAlignHorizontal : 'LEFT';
    const textDecoration = this.isNotMixed(node.textDecoration) ? (node.textDecoration as TextDecoration) : 'NONE';
    const textCase = this.isNotMixed(node.textCase) ? (node.textCase as TextCase) : 'ORIGINAL';

    return {
      fontFamily: fontName.family,
      fontSize: fontSize as number,
      fontWeight: fontWeight as number,
      lineHeight: this.formatLineHeight(lineHeight),
      letterSpacing: this.formatLetterSpacing(letterSpacing),
      textAlign: textAlignHorizontal.toLowerCase(),
      textDecoration: textDecoration,
      textTransform: this.mapTextCase(textCase),
    };
  }

  /**
   * Check if a value is not the Figma mixed symbol.
   * This helper handles the case where figma.mixed might not be defined (e.g., in tests).
   */
  private isNotMixed(value: any): boolean {
    // In test environment, figma might not be defined
    if (typeof figma === 'undefined') {
      return true;
    }
    return value !== figma.mixed;
  }

  /**
   * Convert Figma RGB color (0-1 range) to CSS hex or rgba format.
   * @param color - Figma RGB color object
   * @param opacity - Optional opacity value (0-1)
   * @returns CSS color string (hex or rgba)
   */
  private rgbToHex(color: RGB, opacity?: number): string {
    const r = Math.round(color.r * 255);
    const g = Math.round(color.g * 255);
    const b = Math.round(color.b * 255);

    // If opacity is less than 1, use rgba format
    if (opacity !== undefined && opacity < 1) {
      return `rgba(${r}, ${g}, ${b}, ${opacity.toFixed(2)})`;
    }

    // Otherwise use hex format
    const toHex = (n: number) => {
      const hex = n.toString(16);
      return hex.length === 1 ? '0' + hex : hex;
    };

    return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
  }

  /**
   * Map Figma fill type to our FillProperty type.
   */
  private mapFillType(type: string): 'solid' | 'gradient' | 'image' {
    if (type === 'SOLID') return 'solid';
    if (type === 'IMAGE') return 'image';
    return 'gradient';
  }

  /**
   * Map Figma stroke align to our format.
   */
  private mapStrokeAlign(align: string): 'inside' | 'outside' | 'center' {
    if (align === 'INSIDE') return 'inside';
    if (align === 'OUTSIDE') return 'outside';
    return 'center';
  }

  /**
   * Map Figma effect type to our EffectProperty type.
   */
  private mapEffectType(type: string): 'drop-shadow' | 'inner-shadow' | 'blur' {
    if (type === 'DROP_SHADOW') return 'drop-shadow';
    if (type === 'INNER_SHADOW') return 'inner-shadow';
    return 'blur';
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
