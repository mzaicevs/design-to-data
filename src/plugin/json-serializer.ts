import { ExtractedNode, ExtractedSchema } from '../types';

/**
 * JSONSerializer is responsible for converting extracted node data into
 * a well-formatted JSON string with metadata.
 */
export class JSONSerializer {
  private pluginVersion: string;

  constructor(pluginVersion: string = '1.0.0') {
    this.pluginVersion = pluginVersion;
  }

  /**
   * Serializes extracted nodes into a JSON string with metadata.
   * 
   * @param nodes - Array of extracted nodes to serialize
   * @param fileName - Name of the Figma file (optional)
   * @returns Formatted JSON string with proper indentation
   */
  serialize(nodes: ExtractedNode[], fileName: string = 'Untitled'): string {
    const schema: ExtractedSchema = {
      metadata: {
        fileName,
        timestamp: new Date().toISOString(),
        pluginVersion: this.pluginVersion,
      },
      nodes,
    };

    // Serialize with 2-space indentation for readability
    return JSON.stringify(schema, null, 2);
  }
}
