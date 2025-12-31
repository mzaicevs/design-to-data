/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { StyleExtractor } from '../../src/plugin/style-extractor';

// Generator for RGB colors (Figma format: 0-1 range)
const rgbArbitrary = fc.record({
  r: fc.double({ min: 0, max: 1, noNaN: true }),
  g: fc.double({ min: 0, max: 1, noNaN: true }),
  b: fc.double({ min: 0, max: 1, noNaN: true }),
});

// Generator for solid paint
const solidPaintArbitrary = fc.record({
  type: fc.constant('SOLID' as const),
  color: rgbArbitrary,
  opacity: fc.double({ min: 0, max: 1, noNaN: true }),
  visible: fc.boolean(),
  blendMode: fc.constantFrom('NORMAL', 'MULTIPLY', 'SCREEN', 'OVERLAY'),
});

// Generator for stroke properties
const strokeNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('RECTANGLE' as const),
  visible: fc.boolean(),
  locked: fc.boolean(),
  strokes: fc.array(solidPaintArbitrary, { minLength: 1, maxLength: 3 }),
  strokeWeight: fc.double({ min: 0.5, max: 10 }),
  strokeAlign: fc.constantFrom('INSIDE', 'OUTSIDE', 'CENTER'),
  dashPattern: fc.oneof(
    fc.constant([]),
    fc.array(fc.double({ min: 1, max: 20 }), { minLength: 2, maxLength: 4 })
  ),
});

// Generator for effect (shadow)
const shadowEffectArbitrary = fc.record({
  type: fc.constantFrom('DROP_SHADOW', 'INNER_SHADOW'),
  color: fc.record({
    r: fc.double({ min: 0, max: 1 }),
    g: fc.double({ min: 0, max: 1 }),
    b: fc.double({ min: 0, max: 1 }),
    a: fc.double({ min: 0, max: 1 }),
  }),
  offset: fc.record({
    x: fc.double({ min: -50, max: 50 }),
    y: fc.double({ min: -50, max: 50 }),
  }),
  radius: fc.double({ min: 0, max: 50 }),
  spread: fc.double({ min: 0, max: 20 }),
  visible: fc.boolean(),
  blendMode: fc.constant('NORMAL'),
});

// Generator for blur effect
const blurEffectArbitrary = fc.record({
  type: fc.constant('LAYER_BLUR' as const),
  radius: fc.double({ min: 0, max: 50 }),
  visible: fc.boolean(),
});

// Generator for corner radius node
const cornerRadiusNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('RECTANGLE' as const),
  visible: fc.boolean(),
  locked: fc.boolean(),
  cornerRadius: fc.double({ min: 0, max: 50 }),
});

describe('Style Properties', () => {
  // Feature: figma-extractor, Property 5: Style Properties Completeness
  // Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5
  it('Property 5: For any node with visual styling, all present style properties should be captured in the extracted output', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          type: fc.constant('RECTANGLE' as const),
          visible: fc.boolean(),
          locked: fc.boolean(),
          fills: fc.array(solidPaintArbitrary, { minLength: 1, maxLength: 3 }),
          strokes: fc.array(solidPaintArbitrary, { minLength: 0, maxLength: 2 }),
          strokeWeight: fc.double({ min: 0.5, max: 10 }),
          strokeAlign: fc.constantFrom('INSIDE', 'OUTSIDE', 'CENTER'),
          effects: fc.array(
            fc.oneof(shadowEffectArbitrary, blurEffectArbitrary),
            { minLength: 0, maxLength: 3 }
          ),
          cornerRadius: fc.double({ min: 0, max: 50 }),
          opacity: fc.double({ min: 0, max: 1 }),
        }),
        (node: any) => {
          const extractor = new StyleExtractor();
          const styles = extractor.extractStyles(node as SceneNode);

          // Verify fills are captured
          if (node.fills && node.fills.length > 0) {
            const visibleFills = node.fills.filter((f: any) => f.visible !== false);
            if (visibleFills.length > 0) {
              expect(styles.fills).toBeDefined();
              expect(styles.fills!.length).toBeGreaterThan(0);
            }
          }

          // Verify strokes are captured
          if (node.strokes && node.strokes.length > 0) {
            const visibleStrokes = node.strokes.filter((s: any) => s.visible !== false);
            if (visibleStrokes.length > 0) {
              expect(styles.strokes).toBeDefined();
              expect(styles.strokes!.length).toBeGreaterThan(0);
              
              // Verify stroke properties
              styles.strokes!.forEach(stroke => {
                expect(stroke.color).toBeDefined();
                expect(stroke.weight).toBeDefined();
                expect(stroke.align).toBeDefined();
              });
            }
          }

          // Verify effects are captured
          if (node.effects && node.effects.length > 0) {
            const visibleEffects = node.effects.filter((e: any) => e.visible !== false);
            if (visibleEffects.length > 0) {
              expect(styles.effects).toBeDefined();
              expect(styles.effects!.length).toBeGreaterThan(0);
              
              // Verify effect properties
              styles.effects!.forEach(effect => {
                expect(effect.type).toBeDefined();
                expect(effect.radius).toBeDefined();
              });
            }
          }

          // Verify corner radius is captured
          if (node.cornerRadius !== undefined) {
            expect(styles.cornerRadius).toBeDefined();
          }

          // Verify opacity is captured
          if (node.opacity !== undefined) {
            expect(styles.opacity).toBe(node.opacity);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 6: Color Format Conversion
  // Validates: Requirements 2.6
  it('Property 6: For any Figma color value (RGB 0-1 range), the extracted output should contain a valid CSS-compatible color format', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          type: fc.constant('RECTANGLE' as const),
          visible: fc.boolean(),
          locked: fc.boolean(),
          fills: fc.array(
            fc.record({
              type: fc.constant('SOLID' as const),
              color: rgbArbitrary,
              opacity: fc.double({ min: 0, max: 1 }),
              visible: fc.constant(true),
              blendMode: fc.constant('NORMAL'),
            }),
            { minLength: 1, maxLength: 3 }
          ),
        }),
        (node: any) => {
          const extractor = new StyleExtractor();
          const styles = extractor.extractStyles(node as SceneNode);

          // Verify fills exist
          expect(styles.fills).toBeDefined();
          expect(styles.fills!.length).toBeGreaterThan(0);

          // Verify each fill has a valid CSS color format
          styles.fills!.forEach((fill, index) => {
            expect(fill.color).toBeDefined();
            
            const color = fill.color!;
            const originalOpacity = node.fills[index].opacity;

            // Check if color is in valid CSS format
            if (originalOpacity < 1) {
              // Should be rgba format
              expect(color).toMatch(/^rgba\(\d+,\s*\d+,\s*\d+,\s*\d+(\.\d+)?\)$/);
            } else {
              // Should be hex format
              expect(color).toMatch(/^#[0-9a-f]{6}$/i);
            }

            // Verify color values are in valid range
            if (color.startsWith('#')) {
              // Hex format - verify it's 6 characters after #
              expect(color.length).toBe(7);
            } else if (color.startsWith('rgba')) {
              // RGBA format - extract and verify values
              const match = color.match(/rgba\((\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\)/);
              expect(match).not.toBeNull();
              
              if (match) {
                const [, r, g, b, a] = match;
                expect(parseInt(r)).toBeGreaterThanOrEqual(0);
                expect(parseInt(r)).toBeLessThanOrEqual(255);
                expect(parseInt(g)).toBeGreaterThanOrEqual(0);
                expect(parseInt(g)).toBeLessThanOrEqual(255);
                expect(parseInt(b)).toBeGreaterThanOrEqual(0);
                expect(parseInt(b)).toBeLessThanOrEqual(255);
                expect(parseFloat(a)).toBeGreaterThanOrEqual(0);
                expect(parseFloat(a)).toBeLessThanOrEqual(1);
              }
            }
          });

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 29: Multiple Fill Order Preservation
  // Validates: Requirements 8.4
  it('Property 29: For any node with multiple fills, the order of fills in the extracted output should match the order in Figma', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          type: fc.constant('RECTANGLE' as const),
          visible: fc.boolean(),
          locked: fc.boolean(),
          fills: fc.array(
            fc.oneof(
              // Solid fill
              fc.record({
                type: fc.constant('SOLID' as const),
                color: rgbArbitrary,
                opacity: fc.double({ min: 0, max: 1 }),
                visible: fc.constant(true),
                blendMode: fc.constantFrom('NORMAL', 'MULTIPLY', 'SCREEN', 'OVERLAY'),
              }),
              // Gradient fill
              fc.record({
                type: fc.constantFrom('GRADIENT_LINEAR', 'GRADIENT_RADIAL', 'GRADIENT_ANGULAR', 'GRADIENT_DIAMOND'),
                opacity: fc.double({ min: 0, max: 1 }),
                visible: fc.constant(true),
                blendMode: fc.constantFrom('NORMAL', 'MULTIPLY', 'SCREEN', 'OVERLAY'),
                gradientStops: fc.array(
                  fc.record({
                    position: fc.double({ min: 0, max: 1 }),
                    color: rgbArbitrary,
                  }),
                  { minLength: 2, maxLength: 4 }
                ),
              }),
              // Image fill
              fc.record({
                type: fc.constant('IMAGE' as const),
                opacity: fc.double({ min: 0, max: 1 }),
                visible: fc.constant(true),
                blendMode: fc.constantFrom('NORMAL', 'MULTIPLY', 'SCREEN', 'OVERLAY'),
                imageHash: fc.string({ minLength: 10, maxLength: 20 }),
                scaleMode: fc.constantFrom('FILL', 'FIT', 'CROP', 'TILE'),
              })
            ),
            { minLength: 2, maxLength: 5 }
          ),
        }),
        (node: any) => {
          const extractor = new StyleExtractor();
          const styles = extractor.extractStyles(node as SceneNode);

          // Verify fills exist
          expect(styles.fills).toBeDefined();
          
          // Get visible fills from the original node
          const visibleFills = node.fills.filter((f: any) => f.visible !== false);
          
          // Verify the number of extracted fills matches visible fills
          expect(styles.fills!.length).toBe(visibleFills.length);

          // Verify the order is preserved by checking each fill's type and properties
          styles.fills!.forEach((extractedFill, index) => {
            const originalFill = visibleFills[index];
            
            // Verify type mapping is correct
            if (originalFill.type === 'SOLID') {
              expect(extractedFill.type).toBe('solid');
            } else if (originalFill.type === 'IMAGE') {
              expect(extractedFill.type).toBe('image');
            } else if (originalFill.type.startsWith('GRADIENT')) {
              expect(extractedFill.type).toBe('gradient');
            }
            
            // Verify opacity is preserved
            expect(extractedFill.opacity).toBe(originalFill.opacity);
            
            // Verify blend mode is preserved
            expect(extractedFill.blendMode).toBe(originalFill.blendMode);
          });

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
