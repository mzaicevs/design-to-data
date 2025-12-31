# Design to Data

> Turn designs into structured data

A Figma plugin that extracts comprehensive design information from selected nodes and outputs structured JSON. Captures styles, layouts, components, and content hierarchies to bridge design and development workflows.

## Features

- 🎨 **Complete Style Extraction** - Colors, typography, borders, shadows, and effects
- 📐 **Layout Information** - Positions, dimensions, auto-layout, and constraints
- 🧩 **Component Analysis** - Identifies components, instances, and variants
- 📝 **Content Extraction** - Text content with mixed styles and formatting
- 🌳 **Hierarchical Structure** - Preserves parent-child relationships
- 📦 **JSON Output** - Clean, structured data ready for code generation

## Development

### Setup

```bash
npm install
```

### Build

```bash
npm run build
```

### Watch Mode

```bash
npm run watch
```

### Testing

Run the test suite:

```bash
npm test
```

Run tests in watch mode:

```bash
npm run test:watch
```

## Project Structure

```
├── src/
│   ├── plugin/          # Plugin code (runs in Figma sandbox)
│   │   └── code.ts      # Main plugin entry point
│   └── ui/              # UI code (runs in iframe)
│       ├── ui.html      # UI HTML
│       └── ui.ts        # UI TypeScript
├── tests/
│   ├── unit/            # Unit tests
│   └── properties/      # Property-based tests
├── dist/                # Build output
├── manifest.json        # Figma plugin manifest
├── package.json         # Dependencies and scripts
├── tsconfig.json        # TypeScript configuration
└── vitest.config.ts     # Test configuration
```

## Installation

### For Users

Install directly from the Figma Community:

👉 **[Get Design to Data on Figma Community](https://www.figma.com/community/plugin/1587866448558983721/design-to-data)**

### For Development

1. Clone this repository:
   ```bash
   git clone https://github.com/YOUR_USERNAME/design-to-data.git
   cd design-to-data
   ```

2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the plugin:
   ```bash
   npm run build
   ```

4. In Figma, go to **Plugins → Development → Import plugin from manifest**
5. Select the `manifest.json` file from this project

## Usage

1. Select one or more design nodes in Figma
2. Run the plugin from **Plugins → Development → Design to Data**
3. Click **"Extract Selection"** to generate JSON data
4. Copy the output to use in your development workflow

## Output Format

The plugin generates structured JSON with the following information:

```json
{
  "metadata": {
    "fileName": "Your Design File",
    "extractedAt": "2025-12-31T12:00:00.000Z",
    "pluginVersion": "1.0.0"
  },
  "nodes": [
    {
      "id": "123:456",
      "name": "Button",
      "type": "FRAME",
      "styles": { /* colors, typography, effects */ },
      "layout": { /* position, size, auto-layout */ },
      "content": { /* text content */ },
      "component": { /* component info */ },
      "children": [ /* nested nodes */ ]
    }
  ]
}
```

## Use Cases

- 🚀 **Code Generation** - Automate HTML/CSS generation from designs
- 📚 **Design Systems** - Document component specifications
- 🔄 **Design-to-Code Workflows** - Bridge designer-developer handoff
- 🤖 **Automation** - Build tools that process design data programmatically
- 📊 **Design Analysis** - Extract metrics and patterns from designs

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

MIT License - see [LICENSE](LICENSE) file for details

## Acknowledgments

Built with TypeScript and tested with Vitest for reliability.
