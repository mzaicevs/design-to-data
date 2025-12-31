# Design Document: Figma Extractor Plugin

## Overview

The Figma Extractor Plugin is a Figma plugin that extracts design information from selected Figma nodes and outputs a structured JSON schema. This plugin bridges the gap between design and development by providing machine-readable design data that can be used to generate static HTML/CSS pages or component code.

The plugin consists of two main parts:
1. **Plugin UI**: A simple interface running in an iframe that allows users to trigger extraction and view/copy results
2. **Plugin Code**: The main extraction logic that runs in Figma's plugin sandbox, with access to the Figma API

The extraction process traverses the selected design nodes, captures their properties (styling, layout, hierarchy, content), and serializes everything into a well-structured JSON format.

## Architecture

### High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Figma Application                     │
│  ┌────────────────────────────────────────────────────┐ │
│  │              Plugin Sandbox (Main)                  │ │
│  │  ┌──────────────────────────────────────────────┐  │ │
│  │  │         Extractor Engine                      │  │ │
│  │  │  - Node Traverser                             │  │ │
│  │  │  - Style Extractor                            │  │ │
│  │  │  - Layout Extractor                           │  │ │
│  │  │  - Component Analyzer                         │  │ │
│  │  └──────────────────────────────────────────────┘  │ │
│  │                      ↓                              │ │
│  │  ┌──────────────────────────────────────────────┐  │ │
│  │  │         JSON Serializer                       │  │ │
│  │  └──────────────────────────────────────────────┘  │ │
│  └────────────────────────────────────────────────────┘ │
│                      ↓ (postMessage)                    │
│  ┌────────────────────────────────────────────────────┐ │
│  │              Plugin UI (iframe)                     │ │
│  │  - Extraction trigger button                        │ │
│  │  - JSON output display                              │ │
│  │  - Copy to clipboard functionality                  │ │
│  └────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────┘
```

### Communication Flow

1. User selects nodes in Figma and opens the plugin
2. Plugin UI sends extraction request to Plugin Code via `postMessage`
3. Plugin Code accesses Figma API to traverse and extract node data
4. Extracted data is serialized to JSON
5. JSON is sent back to Plugin UI via `postMessage`
6. Plugin UI displays the JSON and provides copy functionality

## Components and Interfaces

### 1. Plugin UI Component

**Responsibilities:**
- Display user interface for plugin interaction
- Trigger extraction process
- Display extraction results
- Provide clipboard copy functionality
- Show loading states and error messages

**Interface:**
```typescript
interface PluginUIMessage {
  type: 'extract' | 'copy-to-clipboard';
}

interface PluginCodeMessage {
  type: 'extraction-complete' | 'extraction-error' | 'no-selection';
  data?: ExtractedSchema;
  error?: string;
}
```

### 2. Node Traverser

**Responsibilities:**
- Recursively traverse selected nodes and their children
- Build hierarchical structure of design tree
- Identify node types

**Interface:**
```typescript
interface NodeTraverser {
  traverse(nodes: SceneNode[]): ExtractedNode[];
}

interface ExtractedNode {
  id: string;
  name: string;
  type: string;
  children?: ExtractedNode[];
  styles?: StyleProperties;
  layout?: LayoutProperties;
  content?: ContentProperties;
  component?: ComponentProperties;
}
```

### 3. Style Extractor

**Responsibilities:**
- Extract visual styling properties from nodes
- Convert Figma color formats to CSS-compatible formats
- Capture fills, strokes, effects, and typography

**Interface:**
```typescript
interface StyleExtractor {
  extractStyles(node: SceneNode): StyleProperties;
}

interface StyleProperties {
  fills?: FillProperty[];
  strokes?: StrokeProperty[];
  effects?: EffectProperty[];
  typography?: TypographyProperty;
  cornerRadius?: number | number[];
  opacity?: number;
}

interface FillProperty {
  type: 'solid' | 'gradient' | 'image';
  color?: string;
  opacity?: number;
  blendMode?: string;
}

interface StrokeProperty {
  color: string;
  weight: number;
  align: 'inside' | 'outside' | 'center';
  dashPattern?: number[];
}

interface EffectProperty {
  type: 'drop-shadow' | 'inner-shadow' | 'blur';
  color?: string;
  offset?: { x: number; y: number };
  radius: number;
  spread?: number;
}

interface TypographyProperty {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: number;
  textAlign: string;
  textDecoration?: string;
  textTransform?: string;
}
```

### 4. Layout Extractor

**Responsibilities:**
- Extract positioning and sizing information
- Capture auto-layout properties
- Extract constraints and responsive behavior settings

**Interface:**
```typescript
interface LayoutExtractor {
  extractLayout(node: SceneNode): LayoutProperties;
}

interface LayoutProperties {
  x: number;
  y: number;
  width: number;
  height: number;
  constraints?: ConstraintProperties;
  autoLayout?: AutoLayoutProperties;
  zIndex?: number;
}

interface ConstraintProperties {
  horizontal: 'left' | 'right' | 'center' | 'left-right' | 'scale';
  vertical: 'top' | 'bottom' | 'center' | 'top-bottom' | 'scale';
}

interface AutoLayoutProperties {
  mode: 'horizontal' | 'vertical' | 'wrap';
  spacing: number;
  padding: { top: number; right: number; bottom: number; left: number };
  primaryAlign: 'min' | 'center' | 'max' | 'space-between';
  counterAlign: 'min' | 'center' | 'max';
}
```

### 5. Component Analyzer

**Responsibilities:**
- Identify components and component instances
- Extract component variant information
- Capture property overrides in instances

**Interface:**
```typescript
interface ComponentAnalyzer {
  analyzeComponent(node: SceneNode): ComponentProperties | null;
}

interface ComponentProperties {
  isComponent: boolean;
  isInstance: boolean;
  mainComponentId?: string;
  variantProperties?: Record<string, string>;
  overrides?: Record<string, any>;
}
```

### 6. Content Extractor

**Responsibilities:**
- Extract text content with formatting
- Identify and reference image assets
- Capture vector data

**Interface:**
```typescript
interface ContentExtractor {
  extractContent(node: SceneNode): ContentProperties | null;
}

interface ContentProperties {
  text?: TextContent;
  image?: ImageContent;
  vector?: VectorContent;
}

interface TextContent {
  characters: string;
  styleRanges?: Array<{
    start: number;
    end: number;
    style: TypographyProperty;
  }>;
}

interface ImageContent {
  imageRef: string;
  scaleMode: 'fill' | 'fit' | 'crop' | 'tile';
}

interface VectorContent {
  svgData?: string;
  vectorPaths?: string;
}
```

### 7. JSON Serializer

**Responsibilities:**
- Serialize extracted data to JSON format
- Add metadata (timestamp, version, file info)
- Format output for readability

**Interface:**
```typescript
interface JSONSerializer {
  serialize(nodes: ExtractedNode[]): string;
}

interface ExtractedSchema {
  metadata: {
    fileName: string;
    timestamp: string;
    pluginVersion: string;
  };
  nodes: ExtractedNode[];
}
```

## Data Models

### ExtractedSchema (Root Output)

```typescript
interface ExtractedSchema {
  metadata: {
    fileName: string;
    timestamp: string;
    pluginVersion: string;
  };
  nodes: ExtractedNode[];
}
```

### ExtractedNode (Core Data Structure)

```typescript
interface ExtractedNode {
  id: string;
  name: string;
  type: string;
  visible: boolean;
  locked: boolean;
  children?: ExtractedNode[];
  styles?: StyleProperties;
  layout?: LayoutProperties;
  content?: ContentProperties;
  component?: ComponentProperties;
}
```

### Color Representation

Colors will be converted from Figma's RGB format (0-1 range) to CSS-compatible formats:
- Solid colors: `#RRGGBB` (hex) or `rgba(r, g, b, a)` if opacity < 1
- Gradients: Array of color stops with positions

## Correctness Properties


*A property is a characteristic or behavior that should hold true across all valid executions of a system—essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Complete Node Traversal
*For any* set of selected Figma nodes, extracting them should result in output that includes all descendants of those nodes in the tree structure.
**Validates: Requirements 1.1**

### Property 2: Required Node Fields Present
*For any* extracted node, it should contain id, name, and type fields with non-empty values.
**Validates: Requirements 1.2, 1.3**

### Property 3: Hierarchical Structure Preservation
*For any* node tree, the parent-child relationships in the extracted output should match the parent-child relationships in the source Figma tree.
**Validates: Requirements 1.4, 4.2**

### Property 4: Component Instance Identification
*For any* component instance node, the extracted output should mark it as an instance and include a reference to its main component ID.
**Validates: Requirements 1.5, 6.2**

### Property 5: Style Properties Completeness
*For any* node with visual styling (fills, strokes, effects, typography, corner radius), all present style properties should be captured in the extracted output.
**Validates: Requirements 2.1, 2.2, 2.3, 2.4, 2.5**

### Property 6: Color Format Conversion
*For any* Figma color value (RGB 0-1 range), the extracted output should contain a valid CSS-compatible color format (hex or rgba).
**Validates: Requirements 2.6**

### Property 7: Layout Properties Completeness
*For any* node, the extracted output should contain position (x, y) and dimensions (width, height).
**Validates: Requirements 3.1, 3.2**

### Property 8: Auto-Layout Properties Captured
*For any* frame with auto-layout enabled, the extracted output should contain layout mode, spacing, padding, and alignment properties.
**Validates: Requirements 3.3, 3.4**

### Property 9: Constraints Captured
*For any* node with constraints, the extracted output should contain the constraint settings.
**Validates: Requirements 3.5**

### Property 10: Layer Order Preserved
*For any* set of sibling nodes, the z-index or order in the extracted output should match their stacking order in Figma.
**Validates: Requirements 3.6**

### Property 11: Valid JSON Output
*For any* extraction result, the serialized output should be valid JSON that can be parsed without errors.
**Validates: Requirements 4.1**

### Property 12: Metadata Present
*For any* extraction result, the output should contain a metadata section with fileName, timestamp, and pluginVersion fields.
**Validates: Requirements 4.3**

### Property 13: Multiple Selection Array
*For any* extraction with multiple root nodes selected, the output should contain an array with all selected node trees.
**Validates: Requirements 4.4**

### Property 14: Consistent Naming Convention
*For any* extraction result, all property names in the JSON output should follow the same naming convention (all camelCase or all snake_case).
**Validates: Requirements 4.5**

### Property 15: JSON Formatting
*For any* extraction result, the JSON output should be formatted with proper indentation for readability.
**Validates: Requirements 4.6**

### Property 16: Loading State During Extraction
*For any* extraction in progress, the UI should display a loading indicator.
**Validates: Requirements 5.4**

### Property 17: Output Display After Success
*For any* successful extraction, the UI should display the JSON output in a text area.
**Validates: Requirements 5.5**

### Property 18: Error Message Display
*For any* extraction that fails, the UI should display an error message.
**Validates: Requirements 5.7**

### Property 19: Main Component Identification
*For any* main component node, the extracted output should mark it with a component identifier and include its properties.
**Validates: Requirements 6.1**

### Property 20: Component Overrides Captured
*For any* component instance with property overrides, the extracted output should capture which properties have been overridden and their values.
**Validates: Requirements 6.3**

### Property 21: Variant Properties Captured
*For any* component with variant properties, the extracted output should include the variant property definitions.
**Validates: Requirements 6.4**

### Property 22: Component Set Variants Captured
*For any* component set, the extracted output should include all variants and their property combinations.
**Validates: Requirements 6.5**

### Property 23: Text Content Captured
*For any* text node, the extracted output should contain the complete text content matching the source.
**Validates: Requirements 7.1**

### Property 24: Mixed Text Styles Captured
*For any* text node with mixed styles, the extracted output should contain style ranges with correct start/end positions and formatting for each range.
**Validates: Requirements 7.2**

### Property 25: Line Break Preservation
*For any* text content with line breaks, the extracted output should preserve those line breaks in the same positions.
**Validates: Requirements 7.3**

### Property 26: Image Reference Captured
*For any* node with image fills, the extracted output should contain an image reference identifier.
**Validates: Requirements 8.1**

### Property 27: Vector Data Captured
*For any* vector node, the extracted output should contain SVG export data or vector path information.
**Validates: Requirements 8.2**

### Property 28: Image Scale Mode Captured
*For any* image fill, the extracted output should capture the scaling and positioning mode (fill, fit, crop, tile).
**Validates: Requirements 8.3**

### Property 29: Multiple Fill Order Preservation
*For any* node with multiple fills, the order of fills in the extracted output should match the order in Figma.
**Validates: Requirements 8.4**

### Property 30: Error Recovery and Continuation
*For any* extraction where one node causes an error, the extractor should continue processing remaining nodes and include them in the output.
**Validates: Requirements 9.5**

## Error Handling

### Plugin Code Errors

1. **No Selection Error**: When no nodes are selected, send a message to UI indicating no selection
2. **Node Access Error**: If a node cannot be accessed, log the error and continue with remaining nodes
3. **Serialization Error**: If JSON serialization fails, send error message to UI with details
4. **API Error**: If Figma API calls fail, catch and report the error gracefully

### Plugin UI Errors

1. **Message Handling Error**: If postMessage communication fails, display error to user
2. **Clipboard Error**: If copy to clipboard fails, show error message and allow manual copy
3. **Rendering Error**: If UI fails to render results, display error state with retry option

### Error Message Format

All errors should include:
- Error type/category
- Human-readable description
- Suggested action for user (if applicable)

## Testing Strategy

### Dual Testing Approach

This feature will use both unit testing and property-based testing to ensure comprehensive coverage:

- **Unit tests**: Verify specific examples, edge cases, and error conditions
- **Property tests**: Verify universal properties across all inputs using randomized test data

Both testing approaches are complementary and necessary. Unit tests catch concrete bugs in specific scenarios, while property tests verify general correctness across a wide range of inputs.

### Property-Based Testing

We will use **fast-check** (for TypeScript/JavaScript) as our property-based testing library. Each property test will:

- Run a minimum of 100 iterations with randomized inputs
- Be tagged with a comment referencing the design property it validates
- Tag format: `// Feature: figma-extractor, Property N: [property description]`

Each correctness property listed above will be implemented as a single property-based test.

### Unit Testing

Unit tests will focus on:

- Specific examples demonstrating correct behavior (e.g., extracting a simple frame with text)
- Edge cases identified in requirements (empty selection, deeply nested nodes, invisible nodes, locked nodes, missing properties)
- Error conditions (extraction failures, invalid nodes, API errors)
- Integration between components (UI to plugin code communication)

### Test Organization

```
tests/
├── unit/
│   ├── traverser.test.ts
│   ├── style-extractor.test.ts
│   ├── layout-extractor.test.ts
│   ├── component-analyzer.test.ts
│   ├── content-extractor.test.ts
│   ├── serializer.test.ts
│   └── ui.test.ts
└── properties/
    ├── traversal.properties.test.ts
    ├── styles.properties.test.ts
    ├── layout.properties.test.ts
    ├── components.properties.test.ts
    ├── content.properties.test.ts
    └── serialization.properties.test.ts
```

### Mock Strategy

For testing, we will create mock Figma node objects that simulate the Figma API structure. This allows testing without requiring the actual Figma plugin environment.

### Testing Priorities

1. **Critical Path**: Node traversal, style extraction, JSON serialization
2. **High Priority**: Component analysis, layout extraction, error handling
3. **Medium Priority**: UI interactions, clipboard functionality
4. **Low Priority**: Visual formatting, metadata generation
