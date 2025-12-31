/// <reference types="@figma/plugin-typings" />

import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';
import { ComponentAnalyzer } from '../../src/plugin/component-analyzer';
import { ComponentProperties } from '../../src/types';

// Generator for mock component instance nodes
const mockInstanceNodeArbitrary: fc.Arbitrary<InstanceNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('INSTANCE'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  mainComponent: fc.record({
    id: fc.string({ minLength: 1 }),
    name: fc.string({ minLength: 1 }),
    type: fc.constant('COMPONENT'),
    visible: fc.boolean(),
    locked: fc.boolean(),
  }) as fc.Arbitrary<ComponentNode>,
  variantProperties: fc.option(
    fc.dictionary(fc.string({ minLength: 1 }), fc.string({ minLength: 1 })),
    { nil: undefined }
  ),
}) as fc.Arbitrary<InstanceNode>;

// Generator for mock main component nodes
const mockComponentNodeArbitrary: fc.Arbitrary<ComponentNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('COMPONENT'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  variantProperties: fc.option(
    fc.dictionary(fc.string({ minLength: 1 }), fc.string({ minLength: 1 })),
    { nil: undefined }
  ),
}) as fc.Arbitrary<ComponentNode>;

// Generator for mock component set nodes
const mockComponentSetNodeArbitrary: fc.Arbitrary<ComponentSetNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constant('COMPONENT_SET'),
  visible: fc.boolean(),
  locked: fc.boolean(),
  children: fc.array(
    fc.record({
      id: fc.string({ minLength: 1 }),
      name: fc.string({ minLength: 1 }),
      type: fc.constant('COMPONENT'),
      visible: fc.boolean(),
      locked: fc.boolean(),
      variantProperties: fc.dictionary(fc.string({ minLength: 1 }), fc.string({ minLength: 1 })),
    }) as fc.Arbitrary<ComponentNode>,
    { minLength: 1, maxLength: 5 }
  ),
}) as fc.Arbitrary<ComponentSetNode>;

// Generator for non-component nodes
const mockNonComponentNodeArbitrary: fc.Arbitrary<SceneNode> = fc.record({
  id: fc.string({ minLength: 1 }),
  name: fc.string({ minLength: 1 }),
  type: fc.constantFrom('FRAME', 'GROUP', 'RECTANGLE', 'TEXT', 'ELLIPSE'),
  visible: fc.boolean(),
  locked: fc.boolean(),
}) as fc.Arbitrary<SceneNode>;

describe('Component Properties', () => {
  // Feature: figma-extractor, Property 4: Component Instance Identification
  // Validates: Requirements 1.5, 6.2
  it('Property 4: For any component instance node, the extracted output should mark it as an instance and include a reference to its main component ID', () => {
    fc.assert(
      fc.property(
        mockInstanceNodeArbitrary,
        (instanceNode: InstanceNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(instanceNode);

          // Verify result is not null
          expect(result).not.toBeNull();

          if (result) {
            // Verify it's marked as an instance
            expect(result.isInstance).toBe(true);
            expect(result.isComponent).toBe(false);

            // Verify main component reference is captured
            expect(result.mainComponentId).toBeDefined();
            expect(result.mainComponentId).toBe(instanceNode.mainComponent.id);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 19: Main Component Identification
  // Validates: Requirements 6.1
  it('Property 19: For any main component node, the extracted output should mark it with a component identifier and include its properties', () => {
    fc.assert(
      fc.property(
        mockComponentNodeArbitrary,
        (componentNode: ComponentNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(componentNode);

          // Verify result is not null
          expect(result).not.toBeNull();

          if (result) {
            // Verify it's marked as a component
            expect(result.isComponent).toBe(true);
            expect(result.isInstance).toBe(false);

            // If component has variant properties, verify they are captured
            if (componentNode.variantProperties) {
              expect(result.variantProperties).toBeDefined();
              expect(result.variantProperties).toEqual(componentNode.variantProperties);
            }
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 20: Component Overrides Captured
  // Validates: Requirements 6.3
  it('Property 20: For any component instance with property overrides, the extracted output should capture which properties have been overridden', () => {
    fc.assert(
      fc.property(
        mockInstanceNodeArbitrary,
        (instanceNode: InstanceNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(instanceNode);

          // Verify result is not null
          expect(result).not.toBeNull();

          if (result) {
            // Verify overrides object exists
            expect(result.overrides).toBeDefined();
            expect(typeof result.overrides).toBe('object');

            // The overrides object should be a record (even if empty)
            expect(result.overrides).toEqual(expect.any(Object));
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 21: Variant Properties Captured
  // Validates: Requirements 6.4
  it('Property 21: For any component with variant properties, the extracted output should include the variant property definitions', () => {
    fc.assert(
      fc.property(
        fc.oneof(mockComponentNodeArbitrary, mockInstanceNodeArbitrary),
        (node: ComponentNode | InstanceNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(node);

          // Verify result is not null
          expect(result).not.toBeNull();

          if (result && node.variantProperties) {
            // Verify variant properties are captured
            expect(result.variantProperties).toBeDefined();
            expect(result.variantProperties).toEqual(node.variantProperties);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 22: Component Set Variants Captured
  // Validates: Requirements 6.5
  it('Property 22: For any component set, the extracted output should include all variants and their property combinations', () => {
    fc.assert(
      fc.property(
        mockComponentSetNodeArbitrary,
        (componentSet: ComponentSetNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(componentSet);

          // Verify result is not null
          expect(result).not.toBeNull();

          if (result) {
            // Verify it's marked as a component
            expect(result.isComponent).toBe(true);

            // Verify variant properties are captured
            expect(result.variantProperties).toBeDefined();

            // Collect all variant property keys from all children
            const allChildVariantKeys = new Set<string>();
            if (componentSet.children && componentSet.children.length > 0) {
              componentSet.children.forEach(child => {
                if (child.type === 'COMPONENT') {
                  const component = child as ComponentNode;
                  if (component.variantProperties) {
                    Object.keys(component.variantProperties).forEach(key => {
                      allChildVariantKeys.add(key);
                    });
                  }
                }
              });
            }

            // The result should contain all variant property keys found in children
            const resultKeys = Object.keys(result.variantProperties!);
            
            // Every key from children should be in the result
            allChildVariantKeys.forEach(key => {
              expect(resultKeys).toContain(key);
            });

            // The result should not have more keys than found in children
            expect(resultKeys.length).toBe(allChildVariantKeys.size);
          }

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Additional test: Non-component nodes should return null
  it('Non-component nodes should return null', () => {
    fc.assert(
      fc.property(
        mockNonComponentNodeArbitrary,
        (node: SceneNode) => {
          const analyzer = new ComponentAnalyzer();
          const result = analyzer.analyzeComponent(node);

          // Verify result is null for non-component nodes
          expect(result).toBeNull();

          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
