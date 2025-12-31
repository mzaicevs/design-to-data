import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { JSONSerializer } from '../../src/plugin/json-serializer';
import { ExtractedNode } from '../../src/types';

// Arbitraries for generating test data
const extractedNodeArbitrary: fc.Arbitrary<ExtractedNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.oneof(
    fc.constant('FRAME'),
    fc.constant('TEXT'),
    fc.constant('RECTANGLE'),
    fc.constant('COMPONENT')
  ),
  visible: fc.boolean(),
  locked: fc.boolean(),
  children: fc.constant(undefined),
  styles: fc.constant(undefined),
  layout: fc.constant(undefined),
  content: fc.constant(undefined),
  component: fc.constant(undefined),
});

describe('JSON Serialization Properties', () => {
  // Feature: figma-extractor, Property 11: Valid JSON Output
  // Validates: Requirements 4.1
  it('Property 11: For any extraction result, the serialized output should be valid JSON that can be parsed without errors', () => {
    const serializer = new JSONSerializer();

    fc.assert(
      fc.property(
        fc.array(extractedNodeArbitrary, { minLength: 0, maxLength: 10 }),
        fc.string(),
        (nodes, fileName) => {
          const output = serializer.serialize(nodes, fileName);

          // Verify that output is valid JSON by parsing it
          let parsed;
          expect(() => {
            parsed = JSON.parse(output);
          }).not.toThrow();

          // Verify that parsed result is an object
          expect(typeof parsed).toBe('object');
          expect(parsed).not.toBeNull();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 12: Metadata Present
  // Validates: Requirements 4.3
  it('Property 12: For any extraction result, the output should contain a metadata section with fileName, timestamp, and pluginVersion fields', () => {
    const serializer = new JSONSerializer();

    fc.assert(
      fc.property(
        fc.array(extractedNodeArbitrary, { minLength: 0, maxLength: 10 }),
        fc.string(),
        (nodes, fileName) => {
          const output = serializer.serialize(nodes, fileName);
          const parsed = JSON.parse(output);

          // Verify metadata section exists
          expect(parsed).toHaveProperty('metadata');
          expect(typeof parsed.metadata).toBe('object');

          // Verify required metadata fields exist
          expect(parsed.metadata).toHaveProperty('fileName');
          expect(parsed.metadata).toHaveProperty('timestamp');
          expect(parsed.metadata).toHaveProperty('pluginVersion');

          // Verify field types
          expect(typeof parsed.metadata.fileName).toBe('string');
          expect(typeof parsed.metadata.timestamp).toBe('string');
          expect(typeof parsed.metadata.pluginVersion).toBe('string');

          // Verify timestamp is valid ISO format
          expect(() => new Date(parsed.metadata.timestamp)).not.toThrow();
          expect(new Date(parsed.metadata.timestamp).toISOString()).toBe(
            parsed.metadata.timestamp
          );

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 13: Multiple Selection Array
  // Validates: Requirements 4.4
  it('Property 13: For any extraction with multiple root nodes selected, the output should contain an array with all selected node trees', () => {
    const serializer = new JSONSerializer();

    fc.assert(
      fc.property(
        fc.array(extractedNodeArbitrary, { minLength: 1, maxLength: 10 }),
        fc.string(),
        (nodes, fileName) => {
          const output = serializer.serialize(nodes, fileName);
          const parsed = JSON.parse(output);

          // Verify nodes array exists
          expect(parsed).toHaveProperty('nodes');
          expect(Array.isArray(parsed.nodes)).toBe(true);

          // Verify all nodes are present
          expect(parsed.nodes.length).toBe(nodes.length);

          // Verify each node has required fields
          parsed.nodes.forEach((node: any, index: number) => {
            expect(node.id).toBe(nodes[index].id);
            expect(node.name).toBe(nodes[index].name);
            expect(node.type).toBe(nodes[index].type);
          });

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 14: Consistent Naming Convention
  // Validates: Requirements 4.5
  it('Property 14: For any extraction result, all property names in the JSON output should follow the same naming convention (all camelCase)', () => {
    const serializer = new JSONSerializer();

    // Helper function to check if a string is camelCase
    const isCamelCase = (str: string): boolean => {
      // camelCase: starts with lowercase, no underscores, no hyphens
      return /^[a-z][a-zA-Z0-9]*$/.test(str);
    };

    // Helper function to recursively check all property names
    const checkPropertyNames = (obj: any): boolean => {
      if (obj === null || obj === undefined) return true;
      if (typeof obj !== 'object') return true;

      if (Array.isArray(obj)) {
        return obj.every(item => checkPropertyNames(item));
      }

      // Check all keys in the object
      for (const key of Object.keys(obj)) {
        if (!isCamelCase(key)) {
          return false;
        }
        if (!checkPropertyNames(obj[key])) {
          return false;
        }
      }

      return true;
    };

    fc.assert(
      fc.property(
        fc.array(extractedNodeArbitrary, { minLength: 0, maxLength: 10 }),
        fc.string(),
        (nodes, fileName) => {
          const output = serializer.serialize(nodes, fileName);
          const parsed = JSON.parse(output);

          // Verify all property names follow camelCase convention
          expect(checkPropertyNames(parsed)).toBe(true);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 15: JSON Formatting
  // Validates: Requirements 4.6
  it('Property 15: For any extraction result, the JSON output should be formatted with proper indentation for readability', () => {
    const serializer = new JSONSerializer();

    fc.assert(
      fc.property(
        fc.array(extractedNodeArbitrary, { minLength: 1, maxLength: 5 }),
        fc.string(),
        (nodes, fileName) => {
          const output = serializer.serialize(nodes, fileName);

          // Verify output contains newlines (indicating formatting)
          expect(output).toContain('\n');

          // Verify output contains proper indentation (2 spaces)
          expect(output).toMatch(/\n {2}/);

          // Verify that parsing and re-stringifying with same format produces same output
          const parsed = JSON.parse(output);
          const reformatted = JSON.stringify(parsed, null, 2);
          expect(output).toBe(reformatted);

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
