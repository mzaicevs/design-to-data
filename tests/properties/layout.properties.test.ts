/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { LayoutExtractor } from '../../src/plugin/layout-extractor';

// Generator for basic layout node (with position and dimensions)
const basicLayoutNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constantFrom('RECTANGLE', 'FRAME', 'TEXT', 'ELLIPSE'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  x: fc.double({ min: -1000, max: 1000, noNaN: true }),
  y: fc.double({ min: -1000, max: 1000, noNaN: true }),
  width: fc.double({ min: 1, max: 2000, noNaN: true }),
  height: fc.double({ min: 1, max: 2000, noNaN: true }),
});

// Generator for constraints
const constraintsArbitrary = fc.record({
  horizontal: fc.constantFrom('LEFT', 'RIGHT', 'CENTER', 'LEFT_RIGHT', 'SCALE'),
  vertical: fc.constantFrom('TOP', 'BOTTOM', 'CENTER', 'TOP_BOTTOM', 'SCALE'),
});

// Generator for node with constraints
const nodeWithConstraintsArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('RECTANGLE' as const),
  visible: fc.boolean(),
  locked: fc.boolean(),
  x: fc.double({ min: -1000, max: 1000, noNaN: true }),
  y: fc.double({ min: -1000, max: 1000, noNaN: true }),
  width: fc.double({ min: 1, max: 2000, noNaN: true }),
  height: fc.double({ min: 1, max: 2000, noNaN: true }),
  constraints: constraintsArbitrary,
});

// Generator for auto-layout frame
const autoLayoutFrameArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('FRAME' as const),
  visible: fc.boolean(),
  locked: fc.boolean(),
  x: fc.double({ min: -1000, max: 1000, noNaN: true }),
  y: fc.double({ min: -1000, max: 1000, noNaN: true }),
  width: fc.double({ min: 1, max: 2000, noNaN: true }),
  height: fc.double({ min: 1, max: 2000, noNaN: true }),
  layoutMode: fc.constantFrom('HORIZONTAL', 'VERTICAL'),
  itemSpacing: fc.double({ min: 0, max: 100, noNaN: true }),
  paddingTop: fc.double({ min: 0, max: 100, noNaN: true }),
  paddingRight: fc.double({ min: 0, max: 100, noNaN: true }),
  paddingBottom: fc.double({ min: 0, max: 100, noNaN: true }),
  paddingLeft: fc.double({ min: 0, max: 100, noNaN: true }),
  primaryAxisAlignItems: fc.constantFrom('MIN', 'CENTER', 'MAX', 'SPACE_BETWEEN'),
  counterAxisAlignItems: fc.constantFrom('MIN', 'CENTER', 'MAX'),
});

describe('Layout Properties', () => {
  // Feature: figma-extractor, Property 7: Layout Properties Completeness
  // Validates: Requirements 3.1, 3.2
  it('Property 7: For any node, the extracted output should contain position (x, y) and dimensions (width, height)', () => {
    fc.assert(
      fc.property(
        basicLayoutNodeArbitrary,
        (node: any) => {
          const extractor = new LayoutExtractor();
          const layout = extractor.extractLayout(node as SceneNode);

          // Verify position is captured
          expect(layout.x).toBeDefined();
          expect(layout.y).toBeDefined();
          expect(layout.x).toBe(node.x);
          expect(layout.y).toBe(node.y);

          // Verify dimensions are captured
          expect(layout.width).toBeDefined();
          expect(layout.height).toBeDefined();
          expect(layout.width).toBe(node.width);
          expect(layout.height).toBe(node.height);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 8: Auto-Layout Properties Captured
  // Validates: Requirements 3.3, 3.4
  it('Property 8: For any frame with auto-layout enabled, the extracted output should contain layout mode, spacing, padding, and alignment properties', () => {
    fc.assert(
      fc.property(
        autoLayoutFrameArbitrary,
        (node: any) => {
          const extractor = new LayoutExtractor();
          const layout = extractor.extractLayout(node as SceneNode);

          // Verify auto-layout properties are captured
          expect(layout.autoLayout).toBeDefined();
          
          const autoLayout = layout.autoLayout!;
          
          // Verify layout mode
          expect(autoLayout.mode).toBeDefined();
          expect(['horizontal', 'vertical', 'wrap']).toContain(autoLayout.mode);

          // Verify spacing
          expect(autoLayout.spacing).toBeDefined();
          expect(autoLayout.spacing).toBe(node.itemSpacing);

          // Verify padding
          expect(autoLayout.padding).toBeDefined();
          expect(autoLayout.padding.top).toBe(node.paddingTop);
          expect(autoLayout.padding.right).toBe(node.paddingRight);
          expect(autoLayout.padding.bottom).toBe(node.paddingBottom);
          expect(autoLayout.padding.left).toBe(node.paddingLeft);

          // Verify alignment properties
          expect(autoLayout.primaryAlign).toBeDefined();
          expect(['min', 'center', 'max', 'space-between']).toContain(autoLayout.primaryAlign);
          
          expect(autoLayout.counterAlign).toBeDefined();
          expect(['min', 'center', 'max']).toContain(autoLayout.counterAlign);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 9: Constraints Captured
  // Validates: Requirements 3.5
  it('Property 9: For any node with constraints, the extracted output should contain the constraint settings', () => {
    fc.assert(
      fc.property(
        nodeWithConstraintsArbitrary,
        (node: any) => {
          const extractor = new LayoutExtractor();
          const layout = extractor.extractLayout(node as SceneNode);

          // Verify constraints are captured
          expect(layout.constraints).toBeDefined();
          
          const constraints = layout.constraints!;
          
          // Verify horizontal constraint
          expect(constraints.horizontal).toBeDefined();
          expect(['left', 'right', 'center', 'left-right', 'scale']).toContain(constraints.horizontal);

          // Verify vertical constraint
          expect(constraints.vertical).toBeDefined();
          expect(['top', 'bottom', 'center', 'top-bottom', 'scale']).toContain(constraints.vertical);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 10: Layer Order Preserved
  // Validates: Requirements 3.6
  it('Property 10: For any set of sibling nodes, the z-index in the extracted output should match their stacking order in Figma', () => {
    fc.assert(
      fc.property(
        fc.array(
          fc.record({
            id: fc.string({ minLength: 1 }),
            name: fc.string({ minLength: 1 }),
            type: fc.constant('RECTANGLE' as const),
            visible: fc.boolean(),
            locked: fc.boolean(),
            x: fc.double({ min: 0, max: 1000, noNaN: true }),
            y: fc.double({ min: 0, max: 1000, noNaN: true }),
            width: fc.double({ min: 1, max: 500, noNaN: true }),
            height: fc.double({ min: 1, max: 500, noNaN: true }),
          }),
          { minLength: 2, maxLength: 10 }
        ),
        (childNodes: any[]) => {
          // Create a mock parent node with children
          const parentNode = {
            id: 'parent',
            name: 'Parent',
            type: 'FRAME',
            children: childNodes,
          };

          // Set parent reference for each child
          childNodes.forEach(child => {
            child.parent = parentNode;
          });

          const extractor = new LayoutExtractor();

          // Extract layout for each child and verify z-index matches position
          childNodes.forEach((child, expectedIndex) => {
            const layout = extractor.extractLayout(child as SceneNode);
            
            expect(layout.zIndex).toBeDefined();
            expect(layout.zIndex).toBe(expectedIndex);
          });

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
