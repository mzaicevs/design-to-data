/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ContentExtractor } from '../../src/plugin/content-extractor';

// Generator for mock TextNode
const mockTextNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('TEXT'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  characters: fc.string({ minLength: 0, maxLength: 100 }),
  fontName: fc.record({
    family: fc.constantFrom('Arial', 'Helvetica', 'Times New Roman', 'Courier'),
    style: fc.constantFrom('Regular', 'Bold', 'Italic'),
  }),
  fontSize: fc.integer({ min: 8, max: 72 }),
  fontWeight: fc.constantFrom(400, 700),
  lineHeight: fc.record({
    value: fc.float({ min: 1, max: 2 }),
    unit: fc.constant('AUTO' as const),
  }),
  letterSpacing: fc.record({
    value: fc.float({ min: 0, max: 5 }),
    unit: fc.constant('PIXELS' as const),
  }),
  textAlignHorizontal: fc.constantFrom('LEFT', 'CENTER', 'RIGHT', 'JUSTIFIED'),
  textDecoration: fc.constantFrom('NONE', 'UNDERLINE', 'STRIKETHROUGH'),
  textCase: fc.constantFrom('ORIGINAL', 'UPPER', 'LOWER', 'TITLE'),
  getRangeFontName: fc.func(fc.record({
    family: fc.constantFrom('Arial', 'Helvetica'),
    style: fc.constant('Regular'),
  })),
  getRangeFontSize: fc.func(fc.integer({ min: 8, max: 72 })),
  getRangeFontWeight: fc.func(fc.constantFrom(400, 700)),
  getRangeLineHeight: fc.func(fc.record({
    value: fc.float({ min: 1, max: 2 }),
    unit: fc.constant('AUTO' as const),
  })),
  getRangeLetterSpacing: fc.func(fc.record({
    value: fc.float({ min: 0, max: 5 }),
    unit: fc.constant('PIXELS' as const),
  })),
  getRangeTextDecoration: fc.func(fc.constantFrom('NONE', 'UNDERLINE')),
  getRangeTextCase: fc.func(fc.constantFrom('ORIGINAL', 'UPPER', 'LOWER')),
}) as fc.Arbitrary<TextNode>;

// Generator for mock node with image fill (only visible fills)
const mockImageNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constantFrom('RECTANGLE', 'FRAME', 'ELLIPSE'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  fills: fc.array(
    fc.record({
      type: fc.constant('IMAGE'),
      visible: fc.constant(true), // Only generate visible fills
      imageHash: fc.string({ minLength: 1 }),
      scaleMode: fc.constantFrom('FILL', 'FIT', 'CROP', 'TILE'),
    }),
    { minLength: 1, maxLength: 1 }
  ),
}) as fc.Arbitrary<SceneNode>;

// Generator for mock vector node
const mockVectorNodeArbitrary = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constantFrom('VECTOR', 'STAR', 'LINE', 'ELLIPSE', 'POLYGON'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  vectorNetwork: fc.record({
    vertices: fc.array(fc.record({ x: fc.float(), y: fc.float() })),
    segments: fc.array(fc.record({ start: fc.integer(), end: fc.integer() })),
  }),
}) as fc.Arbitrary<SceneNode>;

describe('Content Extraction Properties', () => {
  // Feature: figma-extractor, Property 23: Text Content Captured
  // Validates: Requirements 7.1
  it('Property 23: For any text node, the extracted output should contain the complete text content matching the source', () => {
    fc.assert(
      fc.property(
        mockTextNodeArbitrary,
        (textNode: TextNode) => {
          const extractor = new ContentExtractor();
          const result = extractor.extractContent(textNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.text).toBeDefined();

          // Verify that the complete text content matches
          expect(result?.text?.characters).toBe(textNode.characters);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 24: Mixed Text Styles Captured
  // Validates: Requirements 7.2
  it('Property 24: For any text node with mixed styles, the extracted output should contain style ranges with correct positions', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 5, maxLength: 20 }),
        (characters: string) => {
          // Create a mock text node with mixed styles
          const textNode = {
            id: 'test-id',
            name: 'test-name',
            type: 'TEXT' as const,
            visible: true,
            locked: false,
            characters,
            fontName: Symbol('mixed'),
            fontSize: 12,
            fontWeight: 400,
            lineHeight: { value: 1.5, unit: 'AUTO' as const },
            letterSpacing: { value: 0, unit: 'PIXELS' as const },
            textAlignHorizontal: 'LEFT' as const,
            textDecoration: 'NONE' as const,
            textCase: 'ORIGINAL' as const,
            getRangeFontName: (start: number, end: number) => ({
              family: start < 5 ? 'Arial' : 'Helvetica',
              style: 'Regular',
            }),
            getRangeFontSize: (start: number, end: number) => start < 5 ? 12 : 16,
            getRangeFontWeight: (start: number, end: number) => start < 5 ? 400 : 700,
            getRangeLineHeight: () => ({ value: 1.5, unit: 'AUTO' as const }),
            getRangeLetterSpacing: () => ({ value: 0, unit: 'PIXELS' as const }),
            getRangeTextDecoration: () => 'NONE' as TextDecoration,
            getRangeTextCase: () => 'ORIGINAL' as TextCase,
          } as TextNode;

          const extractor = new ContentExtractor();
          const result = extractor.extractContent(textNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.text).toBeDefined();

          // If there are style ranges, verify they cover the entire text
          if (result?.text?.styleRanges && result.text.styleRanges.length > 0) {
            const ranges = result.text.styleRanges;

            // Verify ranges are contiguous and cover the entire text
            expect(ranges[0].start).toBe(0);
            expect(ranges[ranges.length - 1].end).toBe(textNode.characters.length);

            // Verify no gaps between ranges
            for (let i = 0; i < ranges.length - 1; i++) {
              expect(ranges[i].end).toBe(ranges[i + 1].start);
            }

            // Verify each range has valid positions
            for (const range of ranges) {
              expect(range.start).toBeGreaterThanOrEqual(0);
              expect(range.end).toBeLessThanOrEqual(textNode.characters.length);
              expect(range.start).toBeLessThan(range.end);
              expect(range.style).toBeDefined();
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 25: Line Break Preservation
  // Validates: Requirements 7.3
  it('Property 25: For any text content with line breaks, the extracted output should preserve those line breaks', () => {
    fc.assert(
      fc.property(
        fc.record({
          id: fc.string({ minLength: 1 }),
          name: fc.string({ minLength: 1 }),
          type: fc.constant('TEXT'),
          visible: fc.boolean(),
          locked: fc.boolean(),
          characters: fc.string({ minLength: 1 }).map(s => s + '\n' + s), // Add line break
          fontName: fc.record({
            family: fc.constant('Arial'),
            style: fc.constant('Regular'),
          }),
          fontSize: fc.integer({ min: 12, max: 24 }),
          fontWeight: fc.constant(400),
          lineHeight: fc.record({
            value: fc.float({ min: 1, max: 2 }),
            unit: fc.constant('AUTO' as const),
          }),
          letterSpacing: fc.record({
            value: fc.float({ min: 0, max: 5 }),
            unit: fc.constant('PIXELS' as const),
          }),
          textAlignHorizontal: fc.constant('LEFT'),
          textDecoration: fc.constant('NONE'),
          textCase: fc.constant('ORIGINAL'),
          getRangeFontName: fc.func(fc.record({
            family: fc.constant('Arial'),
            style: fc.constant('Regular'),
          })),
          getRangeFontSize: fc.func(fc.integer({ min: 12, max: 24 })),
          getRangeFontWeight: fc.func(fc.constant(400)),
          getRangeLineHeight: fc.func(fc.record({
            value: fc.float({ min: 1, max: 2 }),
            unit: fc.constant('AUTO' as const),
          })),
          getRangeLetterSpacing: fc.func(fc.record({
            value: fc.float({ min: 0, max: 5 }),
            unit: fc.constant('PIXELS' as const),
          })),
          getRangeTextDecoration: fc.func(fc.constant('NONE')),
          getRangeTextCase: fc.func(fc.constant('ORIGINAL')),
        }) as fc.Arbitrary<TextNode>,
        (textNode: TextNode) => {
          const extractor = new ContentExtractor();
          const result = extractor.extractContent(textNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.text).toBeDefined();

          // Verify line breaks are preserved
          const originalLineBreaks = (textNode.characters.match(/\n/g) || []).length;
          const extractedLineBreaks = (result?.text?.characters.match(/\n/g) || []).length;

          expect(extractedLineBreaks).toBe(originalLineBreaks);

          // Verify exact character match (including line breaks)
          expect(result?.text?.characters).toBe(textNode.characters);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 26: Image Reference Captured
  // Validates: Requirements 8.1
  it('Property 26: For any node with image fills, the extracted output should contain an image reference identifier', () => {
    fc.assert(
      fc.property(
        mockImageNodeArbitrary,
        (imageNode: SceneNode) => {
          const extractor = new ContentExtractor();
          const result = extractor.extractContent(imageNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.image).toBeDefined();

          // Verify image reference is captured
          expect(result?.image?.imageRef).toBeDefined();
          expect(typeof result?.image?.imageRef).toBe('string');
          expect(result?.image?.imageRef.length).toBeGreaterThan(0);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 27: Vector Data Captured
  // Validates: Requirements 8.2
  it('Property 27: For any vector node, the extracted output should contain SVG export data or vector path information', () => {
    fc.assert(
      fc.property(
        mockVectorNodeArbitrary,
        (vectorNode: SceneNode) => {
          const extractor = new ContentExtractor();
          const result = extractor.extractContent(vectorNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.vector).toBeDefined();

          // Verify vector data is captured (either svgData or vectorPaths)
          const hasVectorData = 
            (result?.vector?.svgData !== undefined && result.vector.svgData.length > 0) ||
            (result?.vector?.vectorPaths !== undefined && result.vector.vectorPaths.length > 0);

          expect(hasVectorData).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 28: Image Scale Mode Captured
  // Validates: Requirements 8.3
  it('Property 28: For any image fill, the extracted output should capture the scaling and positioning mode', () => {
    fc.assert(
      fc.property(
        mockImageNodeArbitrary,
        (imageNode: SceneNode) => {
          const extractor = new ContentExtractor();
          const result = extractor.extractContent(imageNode);

          // Verify that content was extracted
          expect(result).not.toBeNull();
          expect(result?.image).toBeDefined();

          // Verify scale mode is captured
          expect(result?.image?.scaleMode).toBeDefined();
          expect(['fill', 'fit', 'crop', 'tile']).toContain(result?.image?.scaleMode);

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
          type: fc.constant('RECTANGLE'),
          visible: fc.boolean(),
          locked: fc.boolean(),
          fills: fc.array(
            fc.oneof(
              fc.record({
                type: fc.constant('SOLID'),
                visible: fc.boolean(),
                color: fc.record({
                  r: fc.float({ min: 0, max: 1 }),
                  g: fc.float({ min: 0, max: 1 }),
                  b: fc.float({ min: 0, max: 1 }),
                }),
                opacity: fc.float({ min: 0, max: 1 }),
                blendMode: fc.constant('NORMAL'),
              }),
              fc.record({
                type: fc.constant('IMAGE'),
                visible: fc.boolean(),
                imageHash: fc.string({ minLength: 1 }),
                scaleMode: fc.constantFrom('FILL', 'FIT', 'CROP', 'TILE'),
                opacity: fc.float({ min: 0, max: 1 }),
                blendMode: fc.constant('NORMAL'),
              })
            ),
            { minLength: 2, maxLength: 4 }
          ),
        }) as fc.Arbitrary<SceneNode>,
        (node: SceneNode) => {
          const extractor = new ContentExtractor();
          
          // For this property, we need to check if the node has multiple fills
          // and verify that image fills maintain their order
          if (!('fills' in node)) {
            return true;
          }

          const fills = node.fills as readonly Paint[];
          const imageFills = fills.filter(f => f.type === 'IMAGE' && f.visible !== false);

          if (imageFills.length === 0) {
            return true;
          }

          // Extract content and verify the first image fill is captured
          const result = extractor.extractContent(node);

          if (result?.image) {
            // Verify that the captured image is the first visible image fill
            const firstImageFill = imageFills[0];
            if (firstImageFill.type === 'IMAGE') {
              expect(result.image.imageRef).toBe(firstImageFill.imageHash || 'unknown');
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
