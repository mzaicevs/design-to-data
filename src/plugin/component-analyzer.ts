import { ComponentProperties } from '../types';

/**
 * ComponentAnalyzer is responsible for analyzing Figma components and component instances.
 * This includes identifying main components, instances, variant properties, and overrides.
 */
export class ComponentAnalyzer {
  /**
   * Analyze a Figma node to extract component-related properties.
   * @param node - Figma SceneNode to analyze
   * @returns ComponentProperties object if node is a component or instance, null otherwise
   */
  analyzeComponent(node: SceneNode): ComponentProperties | null {
    // Check if node is a component or instance
    const isComponent = node.type === 'COMPONENT' || node.type === 'COMPONENT_SET';
    const isInstance = node.type === 'INSTANCE';

    if (!isComponent && !isInstance) {
      return null;
    }

    const componentProps: ComponentProperties = {
      isComponent,
      isInstance,
    };

    // Handle component instances
    if (isInstance) {
      const instanceNode = node as InstanceNode;
      
      // Capture main component reference
      if (instanceNode.mainComponent) {
        componentProps.mainComponentId = instanceNode.mainComponent.id;
      }

      // Extract variant properties
      if (instanceNode.variantProperties) {
        componentProps.variantProperties = { ...instanceNode.variantProperties };
      }

      // Capture property overrides
      componentProps.overrides = this.extractOverrides(instanceNode);
    }

    // Handle main components
    if (isComponent) {
      const componentNode = node as ComponentNode | ComponentSetNode;

      // Extract variant properties for component sets
      if (node.type === 'COMPONENT_SET') {
        componentProps.variantProperties = this.extractComponentSetVariants(componentNode as ComponentSetNode);
      } else if (node.type === 'COMPONENT') {
        // Extract variant properties from individual components
        const comp = componentNode as ComponentNode;
        if (comp.variantProperties) {
          componentProps.variantProperties = { ...comp.variantProperties };
        }
      }
    }

    return componentProps;
  }

  /**
   * Extract property overrides from a component instance.
   * @param instance - Figma InstanceNode
   * @returns Record of overridden properties
   */
  private extractOverrides(instance: InstanceNode): Record<string, any> {
    const overrides: Record<string, any> = {};

    // Check for overridden properties by comparing with main component
    if (!instance.mainComponent) {
      return overrides;
    }

    // Capture text overrides
    if ('characters' in instance && 'characters' in instance.mainComponent) {
      if (instance.characters !== instance.mainComponent.characters) {
        overrides.text = instance.characters;
      }
    }

    // Capture visibility overrides
    if (instance.visible !== instance.mainComponent.visible) {
      overrides.visible = instance.visible;
    }

    // Capture fill overrides (simplified check)
    if ('fills' in instance && 'fills' in instance.mainComponent) {
      const instanceFills = instance.fills;
      const mainFills = instance.mainComponent.fills;
      
      if (this.isNotMixed(instanceFills) && this.isNotMixed(mainFills)) {
        if (JSON.stringify(instanceFills) !== JSON.stringify(mainFills)) {
          overrides.fills = 'modified';
        }
      }
    }

    return overrides;
  }

  /**
   * Extract variant properties from a component set.
   * @param componentSet - Figma ComponentSetNode
   * @returns Record of variant properties with their possible values
   */
  private extractComponentSetVariants(componentSet: ComponentSetNode): Record<string, string> {
    const variants: Record<string, string> = {};

    // Iterate through all children (variants) in the component set
    if (componentSet.children) {
      componentSet.children.forEach(child => {
        if (child.type === 'COMPONENT') {
          const component = child as ComponentNode;
          if (component.variantProperties) {
            // Merge variant properties from all variants
            Object.entries(component.variantProperties).forEach(([key, value]) => {
              if (!variants[key]) {
                variants[key] = String(value);
              } else {
                const currentValues = String(variants[key]);
                const newValue = String(value);
                if (!currentValues.includes(newValue)) {
                  // Accumulate multiple values separated by comma
                  variants[key] = `${currentValues},${newValue}`;
                }
              }
            });
          }
        }
      });
    }

    return variants;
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
}
