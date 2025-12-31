# Manual Testing Guide for Figma Extractor Plugin

This guide provides comprehensive instructions for manually testing the Figma Extractor Plugin in the Figma environment.

## Prerequisites

1. Build the plugin:
   ```bash
   npm run build
   ```

2. Load the plugin in Figma:
   - Open Figma Desktop or Figma in browser
   - Go to Plugins → Development → Import plugin from manifest
   - Select the `manifest.json` file from this project
   - The plugin should now appear in your Plugins menu

## Test Scenarios

### Test 1: Basic Node Extraction

**Objective**: Verify that basic node types are extracted correctly.

**Steps**:
1. Create a new Figma file
2. Add the following nodes:
   - A rectangle with solid fill color
   - A text node with some text
   - A frame containing both nodes
3. Select the frame
4. Run the plugin (Plugins → Development → Figma Extractor Plugin)
5. Click "Extract Selection"

**Expected Results**:
- JSON output appears in the text area
- Output contains metadata section with fileName, timestamp, and pluginVersion
- Output contains a nodes array with the frame
- Frame has children array containing rectangle and text nodes
- Rectangle has styles with fill color
- Text node has content with characters
- All nodes have layout properties (x, y, width, height)

**Validation**:
- [ ] JSON is valid and parseable
- [ ] All nodes are present in output
- [ ] Hierarchical structure is preserved
- [ ] Style properties are captured
- [ ] Layout properties are captured
- [ ] Text content is captured

---

### Test 2: No Selection Handling

**Objective**: Verify that the plugin handles no selection gracefully.

**Steps**:
1. Open a Figma file
2. Deselect all nodes (click on empty canvas)
3. Run the plugin
4. Click "Extract Selection"

**Expected Results**:
- A message appears prompting user to select design elements
- No error is displayed
- No JSON output is shown

**Validation**:
- [ ] No selection message is displayed
- [ ] No errors occur
- [ ] UI remains functional

---

### Test 3: Multiple Node Types

**Objective**: Verify extraction of various node types.

**Steps**:
1. Create a new Figma file
2. Add the following nodes:
   - Rectangle with gradient fill
   - Ellipse with stroke
   - Text with multiple font styles
   - Vector/Star shape
   - Image (import any image)
3. Select all nodes
4. Run the plugin and extract

**Expected Results**:
- All node types are extracted
- Rectangle has gradient fill information
- Ellipse has stroke properties
- Text has mixed style ranges (if applicable)
- Vector has vector data indicator
- Image has image reference and scale mode

**Validation**:
- [ ] All node types are present
- [ ] Gradient fills are captured
- [ ] Strokes are captured
- [ ] Mixed text styles are captured
- [ ] Vector data is indicated
- [ ] Image references are captured

---

### Test 4: Auto-Layout Frames

**Objective**: Verify extraction of auto-layout properties.

**Steps**:
1. Create a frame
2. Enable auto-layout (Shift + A)
3. Set layout mode to vertical
4. Add spacing between items (e.g., 16px)
5. Set padding (e.g., 20px all sides)
6. Add 2-3 child elements
7. Select the frame and extract

**Expected Results**:
- Frame has autoLayout property in layout section
- Layout mode is "vertical"
- Spacing value matches what you set
- Padding values are captured
- Alignment properties are captured

**Validation**:
- [ ] Auto-layout properties are present
- [ ] Layout mode is correct
- [ ] Spacing is correct
- [ ] Padding values are correct
- [ ] Alignment is captured

---

### Test 5: Components and Instances

**Objective**: Verify component and instance extraction.

**Steps**:
1. Create a button design (rectangle + text)
2. Convert it to a component (Ctrl/Cmd + Alt + K)
3. Create an instance of the component (drag from assets panel)
4. Override some properties in the instance (e.g., change text)
5. Select both the main component and instance
6. Extract

**Expected Results**:
- Main component has component property with isComponent: true
- Instance has component property with isInstance: true
- Instance references the main component ID
- Overrides are captured in the instance

**Validation**:
- [ ] Main component is identified
- [ ] Instance is identified
- [ ] Main component reference is correct
- [ ] Overrides are captured

---

### Test 6: Component Variants

**Objective**: Verify component variant extraction.

**Steps**:
1. Create a component set with variants:
   - Create a button component
   - Add variant property (e.g., "State" with values "Default", "Hover", "Pressed")
   - Add another variant property (e.g., "Size" with values "Small", "Medium", "Large")
2. Select the component set
3. Extract

**Expected Results**:
- Component set is identified
- All variants are captured
- Variant properties and their combinations are listed

**Validation**:
- [ ] Component set is identified
- [ ] All variants are present
- [ ] Variant properties are captured

---

### Test 7: Deeply Nested Structures

**Objective**: Verify extraction of deeply nested node hierarchies.

**Steps**:
1. Create a nested structure:
   - Frame 1 (root)
     - Frame 2
       - Frame 3
         - Frame 4
           - Rectangle
           - Text
2. Select Frame 1
3. Extract

**Expected Results**:
- All levels of nesting are preserved
- Each frame has children array
- Deepest nodes (rectangle and text) are present
- Hierarchical structure matches the design

**Validation**:
- [ ] All nesting levels are preserved
- [ ] Hierarchy is correct
- [ ] All nodes are present

---

### Test 8: Text with Mixed Styles

**Objective**: Verify extraction of text with multiple styles.

**Steps**:
1. Create a text node
2. Type some text (e.g., "Hello World")
3. Select part of the text and make it bold
4. Select another part and change the font size
5. Select the text node and extract

**Expected Results**:
- Text content is captured
- Style ranges are present
- Each range has correct start/end positions
- Each range has correct style properties

**Validation**:
- [ ] Text content is complete
- [ ] Style ranges are present
- [ ] Range positions are correct
- [ ] Style properties are correct

---

### Test 9: Text with Line Breaks

**Objective**: Verify preservation of line breaks in text.

**Steps**:
1. Create a text node
2. Type multiple lines of text with line breaks:
   ```
   Line 1
   Line 2
   Line 3
   ```
3. Select the text node and extract

**Expected Results**:
- Text content includes line breaks
- Line breaks are preserved in the same positions

**Validation**:
- [ ] Line breaks are present
- [ ] Line breaks are in correct positions

---

### Test 10: Effects (Shadows and Blur)

**Objective**: Verify extraction of effects.

**Steps**:
1. Create a rectangle
2. Add a drop shadow effect
3. Add a blur effect
4. Select the rectangle and extract

**Expected Results**:
- Effects array is present in styles
- Drop shadow has all properties (color, offset, blur, spread)
- Blur effect is captured

**Validation**:
- [ ] Effects are present
- [ ] Shadow properties are complete
- [ ] Blur is captured

---

### Test 11: Corner Radius

**Objective**: Verify extraction of corner radius.

**Steps**:
1. Create a rectangle
2. Set corner radius (e.g., 8px)
3. Try independent corners (different radius for each corner)
4. Select and extract

**Expected Results**:
- Corner radius is captured
- If independent corners, all values are present

**Validation**:
- [ ] Corner radius is present
- [ ] Independent corners are captured correctly

---

### Test 12: Multiple Fills

**Objective**: Verify extraction of nodes with multiple fills.

**Steps**:
1. Create a rectangle
2. Add multiple fills:
   - Solid color fill
   - Gradient fill
   - Image fill (if possible)
3. Adjust opacity and blend modes
4. Select and extract

**Expected Results**:
- All fills are captured
- Fill order is preserved
- Opacity values are correct
- Blend modes are captured

**Validation**:
- [ ] All fills are present
- [ ] Fill order is correct
- [ ] Opacity is correct
- [ ] Blend modes are captured

---

### Test 13: Constraints

**Objective**: Verify extraction of constraint settings.

**Steps**:
1. Create a frame
2. Add a child element
3. Set constraints on the child (e.g., "Left & Right", "Top & Bottom")
4. Select the frame and extract

**Expected Results**:
- Child element has constraints property
- Horizontal and vertical constraints are captured

**Validation**:
- [ ] Constraints are present
- [ ] Horizontal constraints are correct
- [ ] Vertical constraints are correct

---

### Test 14: Invisible and Locked Nodes

**Objective**: Verify extraction of invisible and locked nodes.

**Steps**:
1. Create a frame with multiple children
2. Hide one child (toggle visibility)
3. Lock another child (Ctrl/Cmd + Shift + L)
4. Select the frame and extract

**Expected Results**:
- All children are present in output
- Invisible node has visible: false
- Locked node has locked: true

**Validation**:
- [ ] Invisible nodes are included
- [ ] Visibility state is captured
- [ ] Locked nodes are included
- [ ] Locked state is captured

---

### Test 15: Error Handling

**Objective**: Verify graceful error handling.

**Steps**:
1. Create a complex structure with many nodes
2. Include some unusual configurations
3. Extract and observe for any errors

**Expected Results**:
- Extraction completes even if some nodes cause issues
- Error messages (if any) are clear and helpful
- Plugin doesn't crash

**Validation**:
- [ ] Extraction completes
- [ ] No crashes occur
- [ ] Error messages are helpful

---

### Test 16: Copy to Clipboard

**Objective**: Verify clipboard functionality.

**Steps**:
1. Extract any selection
2. Click "Copy to Clipboard" button
3. Paste into a text editor

**Expected Results**:
- JSON is copied to clipboard
- Pasted content matches the displayed output
- Button shows "✓ Copied!" feedback

**Validation**:
- [ ] Copy works
- [ ] Content is correct
- [ ] Visual feedback is shown

---

### Test 17: Large Selections

**Objective**: Verify performance with large selections.

**Steps**:
1. Create or open a file with many nodes (50+)
2. Select all or a large portion
3. Extract

**Expected Results**:
- Loading indicator appears during extraction
- Extraction completes successfully
- Output is valid JSON
- No performance issues or crashes

**Validation**:
- [ ] Loading indicator appears
- [ ] Extraction completes
- [ ] Output is valid
- [ ] No crashes

---

### Test 18: Color Format Conversion

**Objective**: Verify color format conversion.

**Steps**:
1. Create nodes with various colors
2. Use different opacity values
3. Extract and check color formats

**Expected Results**:
- Solid colors are in hex format (#RRGGBB)
- Colors with opacity < 1 are in rgba format
- Color values are correct

**Validation**:
- [ ] Hex colors are correct
- [ ] RGBA colors are correct
- [ ] Opacity is preserved

---

## JSON Output Validation Checklist

For each test, verify the JSON output structure:

- [ ] Valid JSON (can be parsed)
- [ ] Has metadata section
  - [ ] fileName is present
  - [ ] timestamp is present
  - [ ] pluginVersion is present
- [ ] Has nodes array
- [ ] Each node has:
  - [ ] id (string)
  - [ ] name (string)
  - [ ] type (string)
  - [ ] visible (boolean)
  - [ ] locked (boolean)
  - [ ] layout object (x, y, width, height)
- [ ] Proper indentation (readable)
- [ ] Consistent naming convention (camelCase)

## Reporting Issues

If you encounter any issues during manual testing:

1. Note the test scenario number
2. Describe what you expected vs. what happened
3. Include the JSON output (if applicable)
4. Include screenshots of the Figma design
5. Note any error messages

## Success Criteria

The plugin passes manual testing if:

- All test scenarios pass their validation checklists
- No crashes or unhandled errors occur
- JSON output is always valid and well-formed
- UI is responsive and provides appropriate feedback
- All node types are extracted correctly
- All properties are captured accurately
- Error handling is graceful and informative
