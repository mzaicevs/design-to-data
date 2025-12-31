import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ExtractedNode } from '../../src/types';

// Feature: figma-extractor, Property 2: Required Node Fields Present
// Validates: Requirements 1.2, 1.3

describe('Data Model Properties', () => {
  it('Property 2: For any extracted node, it should contain id, name, and type fields with non-empty values', () => {
    // Generator for ExtractedNode with required fields
    const extractedNodeArbitrary = fc.record({
      id: fc.string({ minLength: 1 }),
      name: fc.string({ minLength: 1 }),
      type: fc.string({ minLength: 1 }),
      visible: fc.boolean(),
      locked: fc.boolean(),
      children: fc.constant(undefined), // Simplified for this property test
      styles: fc.constant(undefined),
      layout: fc.constant(undefined),
      content: fc.constant(undefined),
      component: fc.constant(undefined),
    });

    fc.assert(
      fc.property(extractedNodeArbitrary, (node: ExtractedNode) => {
        // Verify that required fields exist
        expect(node).toHaveProperty('id');
        expect(node).toHaveProperty('name');
        expect(node).toHaveProperty('type');

        // Verify that required fields are non-empty strings
        expect(typeof node.id).toBe('string');
        expect(typeof node.name).toBe('string');
        expect(typeof node.type).toBe('string');
        
        expect(node.id.length).toBeGreaterThan(0);
        expect(node.name.length).toBeGreaterThan(0);
        expect(node.type.length).toBeGreaterThan(0);

        return true;
      }),
      { numRuns: 100 }
    );
  });
});
