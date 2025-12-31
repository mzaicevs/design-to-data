/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import { StyleExtractor } from '../../src/plugin/style-extractor';

describe('StyleExtractor Specific Scenarios', () => {
  // Test nodes with multiple fills (validates Requirement 8.4)
  it('should preserve order of multiple fills', () => {
    const node: any = {
      id: 'multi-fill-node',
      name: 'Multi Fill Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      fills: [
        {
          type: 'SOLID',
          color: { r: 1, g: 0, b: 0 }, // Red
          opacity: 1,
          visible: true,
          blendMode: 'NORMAL',
        },
        {
          type: 'SOLID',
          color: { r: 0, g: 1, b: 0 }, // Green
          opacity: 0.5,
          visible: true,
          blendMode: 'MULTIPLY',
        },
        {
          type: 'SOLID',
          color: { r: 0, g: 0, b: 1 }, // Blue
          opacity: 0.3,
          visible: true,
          blendMode: 'SCREEN',
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify all fills are captured
    expect(styles.fills).toBeDefined();
    expect(styles.fills!.length).toBe(3);

    // Verify order is preserved
    expect(styles.fills![0].color).toBe('#ff0000'); // Red
    expect(styles.fills![0].opacity).toBe(1);
    expect(styles.fills![0].blendMode).toBe('NORMAL');

    expect(styles.fills![1].color).toMatch(/^rgba\(0,\s*255,\s*0,\s*0\.50\)$/); // Green with opacity
    expect(styles.fills![1].opacity).toBe(0.5);
    expect(styles.fills![1].blendMode).toBe('MULTIPLY');

    expect(styles.fills![2].color).toMatch(/^rgba\(0,\s*0,\s*255,\s*0\.30\)$/); // Blue with opacity
    expect(styles.fills![2].opacity).toBe(0.3);
    expect(styles.fills![2].blendMode).toBe('SCREEN');
  });

  // Test gradient fills
  it('should handle gradient fills', () => {
    const node: any = {
      id: 'gradient-node',
      name: 'Gradient Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      fills: [
        {
          type: 'GRADIENT_LINEAR',
          opacity: 1,
          visible: true,
          blendMode: 'NORMAL',
          gradientStops: [
            { position: 0, color: { r: 1, g: 0, b: 0, a: 1 } },
            { position: 1, color: { r: 0, g: 0, b: 1, a: 1 } },
          ],
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify gradient fill is captured
    expect(styles.fills).toBeDefined();
    expect(styles.fills!.length).toBe(1);
    expect(styles.fills![0].type).toBe('gradient');
    expect(styles.fills![0].color).toContain('gradient');
  });

  // Test image fills
  it('should handle image fills', () => {
    const node: any = {
      id: 'image-node',
      name: 'Image Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      fills: [
        {
          type: 'IMAGE',
          opacity: 1,
          visible: true,
          blendMode: 'NORMAL',
          imageHash: 'abc123def456',
          scaleMode: 'FILL',
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify image fill is captured
    expect(styles.fills).toBeDefined();
    expect(styles.fills!.length).toBe(1);
    expect(styles.fills![0].type).toBe('image');
    expect(styles.fills![0].color).toBe('abc123def456');
  });

  // Test invisible fills are filtered out
  it('should filter out invisible fills', () => {
    const node: any = {
      id: 'invisible-fill-node',
      name: 'Invisible Fill Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      fills: [
        {
          type: 'SOLID',
          color: { r: 1, g: 0, b: 0 },
          opacity: 1,
          visible: true,
          blendMode: 'NORMAL',
        },
        {
          type: 'SOLID',
          color: { r: 0, g: 1, b: 0 },
          opacity: 1,
          visible: false, // This should be filtered out
          blendMode: 'NORMAL',
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify only visible fill is captured
    expect(styles.fills).toBeDefined();
    expect(styles.fills!.length).toBe(1);
    expect(styles.fills![0].color).toBe('#ff0000'); // Only red fill
  });

  // Test stroke properties
  it('should extract stroke properties with dash patterns', () => {
    const node: any = {
      id: 'stroke-node',
      name: 'Stroke Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      strokes: [
        {
          type: 'SOLID',
          color: { r: 0, g: 0, b: 0 },
          opacity: 1,
          visible: true,
          blendMode: 'NORMAL',
        },
      ],
      strokeWeight: 2,
      strokeAlign: 'CENTER',
      dashPattern: [5, 3, 2, 3],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify stroke is captured
    expect(styles.strokes).toBeDefined();
    expect(styles.strokes!.length).toBe(1);
    expect(styles.strokes![0].color).toBe('#000000');
    expect(styles.strokes![0].weight).toBe(2);
    expect(styles.strokes![0].align).toBe('center');
    expect(styles.strokes![0].dashPattern).toEqual([5, 3, 2, 3]);
  });

  // Test effects (shadows and blur)
  it('should extract shadow effects with all properties', () => {
    const node: any = {
      id: 'shadow-node',
      name: 'Shadow Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      effects: [
        {
          type: 'DROP_SHADOW',
          color: { r: 0, g: 0, b: 0, a: 0.5 },
          offset: { x: 4, y: 4 },
          radius: 8,
          spread: 2,
          visible: true,
          blendMode: 'NORMAL',
        },
        {
          type: 'INNER_SHADOW',
          color: { r: 1, g: 1, b: 1, a: 0.3 },
          offset: { x: -2, y: -2 },
          radius: 4,
          spread: 0,
          visible: true,
          blendMode: 'NORMAL',
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify effects are captured
    expect(styles.effects).toBeDefined();
    expect(styles.effects!.length).toBe(2);

    // Verify drop shadow
    expect(styles.effects![0].type).toBe('drop-shadow');
    expect(styles.effects![0].color).toMatch(/^rgba\(0,\s*0,\s*0,\s*0\.50\)$/);
    expect(styles.effects![0].offset).toEqual({ x: 4, y: 4 });
    expect(styles.effects![0].radius).toBe(8);
    expect(styles.effects![0].spread).toBe(2);

    // Verify inner shadow
    expect(styles.effects![1].type).toBe('inner-shadow');
    expect(styles.effects![1].color).toMatch(/^rgba\(255,\s*255,\s*255,\s*0\.30\)$/);
    expect(styles.effects![1].offset).toEqual({ x: -2, y: -2 });
    expect(styles.effects![1].radius).toBe(4);
    expect(styles.effects![1].spread).toBe(0);
  });

  // Test blur effect
  it('should extract blur effects', () => {
    const node: any = {
      id: 'blur-node',
      name: 'Blur Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      effects: [
        {
          type: 'LAYER_BLUR',
          radius: 10,
          visible: true,
        },
      ],
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify blur effect is captured
    expect(styles.effects).toBeDefined();
    expect(styles.effects!.length).toBe(1);
    expect(styles.effects![0].type).toBe('blur');
    expect(styles.effects![0].radius).toBe(10);
  });

  // Test corner radius (uniform)
  it('should extract uniform corner radius', () => {
    const node: any = {
      id: 'corner-node',
      name: 'Corner Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      cornerRadius: 12,
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify corner radius is captured
    expect(styles.cornerRadius).toBe(12);
  });

  // Test corner radius (individual corners)
  it('should extract individual corner radii', () => {
    const node: any = {
      id: 'corner-node',
      name: 'Corner Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      topLeftRadius: 10,
      topRightRadius: 20,
      bottomRightRadius: 30,
      bottomLeftRadius: 40,
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify individual corner radii are captured
    expect(styles.cornerRadius).toEqual([10, 20, 30, 40]);
  });

  // Test corner radius (all same individual values)
  it('should return single value when all corner radii are the same', () => {
    const node: any = {
      id: 'corner-node',
      name: 'Corner Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      topLeftRadius: 15,
      topRightRadius: 15,
      bottomRightRadius: 15,
      bottomLeftRadius: 15,
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify single corner radius value is returned
    expect(styles.cornerRadius).toBe(15);
  });

  // Test typography extraction
  it('should extract typography properties from text nodes', () => {
    const node: any = {
      id: 'text-node',
      name: 'Text Node',
      type: 'TEXT',
      visible: true,
      locked: false,
      fontName: { family: 'Inter', style: 'Bold' },
      fontSize: 24,
      fontWeight: 700,
      lineHeight: { value: 32, unit: 'PIXELS' },
      letterSpacing: { value: 0.5, unit: 'PIXELS' },
      textAlignHorizontal: 'CENTER',
      textDecoration: 'UNDERLINE',
      textCase: 'UPPER',
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify typography is captured
    expect(styles.typography).toBeDefined();
    expect(styles.typography!.fontFamily).toBe('Inter');
    expect(styles.typography!.fontSize).toBe(24);
    expect(styles.typography!.fontWeight).toBe(700);
    expect(styles.typography!.lineHeight).toBe(32);
    expect(styles.typography!.letterSpacing).toBe(0.5);
    expect(styles.typography!.textAlign).toBe('center');
    expect(styles.typography!.textDecoration).toBe('UNDERLINE');
    expect(styles.typography!.textTransform).toBe('uppercase');
  });

  // Test opacity extraction
  it('should extract node opacity', () => {
    const node: any = {
      id: 'opacity-node',
      name: 'Opacity Node',
      type: 'RECTANGLE',
      visible: true,
      locked: false,
      opacity: 0.75,
    };

    const extractor = new StyleExtractor();
    const styles = extractor.extractStyles(node as SceneNode);

    // Verify opacity is captured
    expect(styles.opacity).toBe(0.75);
  });
});
