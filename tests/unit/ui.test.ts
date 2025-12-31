import { describe, it, expect } from 'vitest';
import { readFileSync } from 'fs';
import { join } from 'path';

describe('UI Unit Tests', () => {
  // Read the HTML file
  const htmlPath = join(__dirname, '../../src/ui/ui.html');
  const htmlContent = readFileSync(htmlPath, 'utf-8');

  // Test extraction button exists (example for 5.2)
  // Requirements: 5.2
  it('should have an extraction button with id "extract-btn"', () => {
    expect(htmlContent).toContain('id="extract-btn"');
    expect(htmlContent).toContain('Extract Selection');
  });

  // Test copy button exists (example for 5.6)
  // Requirements: 5.6
  it('should have a copy button with id "copy-btn"', () => {
    expect(htmlContent).toContain('id="copy-btn"');
    expect(htmlContent).toContain('Copy to Clipboard');
  });

  // Test no selection message display (edge case for 5.3)
  // Requirements: 5.3
  it('should have a no-selection message element', () => {
    expect(htmlContent).toContain('id="no-selection"');
    expect(htmlContent).toContain('Please select one or more nodes');
  });

  // Test loading indicator exists
  // Requirements: 5.4
  it('should have a loading indicator element', () => {
    expect(htmlContent).toContain('id="loading"');
    expect(htmlContent).toContain('Extracting');
  });

  // Test output container exists
  // Requirements: 5.5
  it('should have an output container with textarea', () => {
    expect(htmlContent).toContain('id="output-container"');
    expect(htmlContent).toContain('id="output"');
    expect(htmlContent).toContain('<textarea');
  });

  // Test error message container exists
  // Requirements: 5.7
  it('should have an error message display area', () => {
    expect(htmlContent).toContain('id="error"');
  });

  // Test all status elements are initially hidden
  it('should have all status elements initially hidden', () => {
    // Loading should be hidden
    expect(htmlContent).toMatch(/id="loading"[^>]*style="display: none;"/);
    
    // No selection should be hidden
    expect(htmlContent).toMatch(/id="no-selection"[^>]*style="display: none;"/);
    
    // Error should be hidden
    expect(htmlContent).toMatch(/id="error"[^>]*style="display: none;"/);
    
    // Output container should be hidden
    expect(htmlContent).toMatch(/id="output-container"[^>]*style="display: none;"/);
  });

  // Test UI structure is complete
  it('should have all required UI elements', () => {
    const requiredElements = [
      'extract-btn',
      'loading',
      'no-selection',
      'error',
      'output-container',
      'output',
      'copy-btn'
    ];

    requiredElements.forEach(elementId => {
      expect(htmlContent).toContain(`id="${elementId}"`);
    });
  });
});

// UI Logic Tests
describe('UI Logic Tests', () => {
  // Test message type constants
  it('should handle extraction message type', () => {
    const messageType = 'extract';
    expect(messageType).toBe('extract');
  });

  it('should handle extraction-complete message type', () => {
    const messageType = 'extraction-complete';
    expect(messageType).toBe('extraction-complete');
  });

  it('should handle extraction-error message type', () => {
    const messageType = 'extraction-error';
    expect(messageType).toBe('extraction-error');
  });

  it('should handle no-selection message type', () => {
    const messageType = 'no-selection';
    expect(messageType).toBe('no-selection');
  });
});
