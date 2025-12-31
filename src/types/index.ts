// Core data model interfaces for Figma Extractor Plugin

// ============================================================================
// Message Interfaces for UI-Plugin Communication
// ============================================================================

export interface PluginUIMessage {
  type: 'extract' | 'copy-to-clipboard';
}

export interface PluginCodeMessage {
  type: 'extraction-complete' | 'extraction-error' | 'no-selection';
  data?: ExtractedSchema;
  error?: string;
}

// ============================================================================
// Style Properties
// ============================================================================

export interface FillProperty {
  type: 'solid' | 'gradient' | 'image';
  color?: string;
  opacity?: number;
  blendMode?: string;
}

export interface StrokeProperty {
  color: string;
  weight: number;
  align: 'inside' | 'outside' | 'center';
  dashPattern?: number[];
}

export interface EffectProperty {
  type: 'drop-shadow' | 'inner-shadow' | 'blur';
  color?: string;
  offset?: { x: number; y: number };
  radius: number;
  spread?: number;
}

export interface TypographyProperty {
  fontFamily: string;
  fontSize: number;
  fontWeight: number;
  lineHeight: number | string;
  letterSpacing: number;
  textAlign: string;
  textDecoration?: string;
  textTransform?: string;
}

export interface StyleProperties {
  fills?: FillProperty[];
  strokes?: StrokeProperty[];
  effects?: EffectProperty[];
  typography?: TypographyProperty;
  cornerRadius?: number | number[];
  opacity?: number;
}

// ============================================================================
// Layout Properties
// ============================================================================

export interface ConstraintProperties {
  horizontal: 'left' | 'right' | 'center' | 'left-right' | 'scale';
  vertical: 'top' | 'bottom' | 'center' | 'top-bottom' | 'scale';
}

export interface AutoLayoutProperties {
  mode: 'horizontal' | 'vertical' | 'wrap';
  spacing: number;
  padding: { top: number; right: number; bottom: number; left: number };
  primaryAlign: 'min' | 'center' | 'max' | 'space-between';
  counterAlign: 'min' | 'center' | 'max';
}

export interface LayoutProperties {
  x: number;
  y: number;
  width: number;
  height: number;
  constraints?: ConstraintProperties;
  autoLayout?: AutoLayoutProperties;
  zIndex?: number;
}

// ============================================================================
// Component Properties
// ============================================================================

export interface ComponentProperties {
  isComponent: boolean;
  isInstance: boolean;
  mainComponentId?: string;
  variantProperties?: Record<string, string>;
  overrides?: Record<string, any>;
}

// ============================================================================
// Content Properties
// ============================================================================

export interface TextContent {
  characters: string;
  styleRanges?: Array<{
    start: number;
    end: number;
    style: TypographyProperty;
  }>;
}

export interface ImageContent {
  imageRef: string;
  scaleMode: 'fill' | 'fit' | 'crop' | 'tile';
}

export interface VectorContent {
  svgData?: string;
  vectorPaths?: string;
}

export interface ContentProperties {
  text?: TextContent;
  image?: ImageContent;
  vector?: VectorContent;
}

// ============================================================================
// Extracted Node (Core Data Structure)
// ============================================================================

export interface ExtractedNode {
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

// ============================================================================
// Extracted Schema (Root Output)
// ============================================================================

export interface ExtractedSchema {
  metadata: {
    fileName: string;
    timestamp: string;
    pluginVersion: string;
  };
  nodes: ExtractedNode[];
}
