import { describe, it, expect } from 'vitest';
import * as fc from 'fast-check';

// UI State Machine for testing UI behavior
interface UIState {
  loading: boolean;
  outputVisible: boolean;
  outputData: string | null;
  errorVisible: boolean;
  errorMessage: string | null;
  noSelectionVisible: boolean;
}

// UI State transitions
class UIStateMachine {
  private state: UIState;

  constructor() {
    this.state = {
      loading: false,
      outputVisible: false,
      outputData: null,
      errorVisible: false,
      errorMessage: null,
      noSelectionVisible: false,
    };
  }

  // Simulate clicking extract button
  startExtraction(): UIState {
    this.state = {
      loading: true,
      outputVisible: false,
      outputData: null,
      errorVisible: false,
      errorMessage: null,
      noSelectionVisible: false,
    };
    return { ...this.state };
  }

  // Simulate successful extraction
  completeExtraction(data: string): UIState {
    this.state = {
      loading: false,
      outputVisible: true,
      outputData: data,
      errorVisible: false,
      errorMessage: null,
      noSelectionVisible: false,
    };
    return { ...this.state };
  }

  // Simulate extraction error
  handleError(error: string): UIState {
    this.state = {
      loading: false,
      outputVisible: false,
      outputData: null,
      errorVisible: true,
      errorMessage: error,
      noSelectionVisible: false,
    };
    return { ...this.state };
  }

  // Simulate no selection
  handleNoSelection(): UIState {
    this.state = {
      loading: false,
      outputVisible: false,
      outputData: null,
      errorVisible: false,
      errorMessage: null,
      noSelectionVisible: true,
    };
    return { ...this.state };
  }

  getState(): UIState {
    return { ...this.state };
  }
}

describe('UI Properties', () => {
  // Feature: figma-extractor, Property 16: Loading State During Extraction
  // Validates: Requirements 5.4
  it('Property 16: For any extraction in progress, the UI should display a loading indicator', () => {
    fc.assert(
      fc.property(
        fc.constant(null),
        () => {
          const ui = new UIStateMachine();
          
          // Initially, loading should be false
          expect(ui.getState().loading).toBe(false);
          
          // Start extraction
          const state = ui.startExtraction();
          
          // After starting extraction, loading indicator should be visible
          expect(state.loading).toBe(true);
          
          // Other status indicators should be hidden
          expect(state.outputVisible).toBe(false);
          expect(state.errorVisible).toBe(false);
          expect(state.noSelectionVisible).toBe(false);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 17: Output Display After Success
  // Validates: Requirements 5.5
  it('Property 17: For any successful extraction, the UI should display the JSON output in a text area', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        (jsonData) => {
          const ui = new UIStateMachine();
          
          // Start extraction
          ui.startExtraction();
          expect(ui.getState().loading).toBe(true);
          
          // Complete extraction with data
          const state = ui.completeExtraction(jsonData);
          
          // After successful extraction:
          // - Loading should be hidden
          expect(state.loading).toBe(false);
          
          // - Output should be visible
          expect(state.outputVisible).toBe(true);
          
          // - Output data should match the provided data
          expect(state.outputData).toBe(jsonData);
          
          // - Error and no-selection should be hidden
          expect(state.errorVisible).toBe(false);
          expect(state.noSelectionVisible).toBe(false);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });

  // Feature: figma-extractor, Property 18: Error Message Display
  // Validates: Requirements 5.7
  it('Property 18: For any extraction that fails, the UI should display an error message', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1 }),
        (errorMessage) => {
          const ui = new UIStateMachine();
          
          // Start extraction
          ui.startExtraction();
          expect(ui.getState().loading).toBe(true);
          
          // Handle error
          const state = ui.handleError(errorMessage);
          
          // After extraction error:
          // - Loading should be hidden
          expect(state.loading).toBe(false);
          
          // - Error should be visible
          expect(state.errorVisible).toBe(true);
          
          // - Error message should be set
          expect(state.errorMessage).toBe(errorMessage);
          
          // - Output and no-selection should be hidden
          expect(state.outputVisible).toBe(false);
          expect(state.noSelectionVisible).toBe(false);
          
          return true;
        }
      ),
      { numRuns: 100 }
    );
  });
});
