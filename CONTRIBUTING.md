# Contributing to Design to Data

Thank you for your interest in contributing! This document provides guidelines for contributing to the project.

## Getting Started

1. Fork the repository
2. Clone your fork: `git clone https://github.com/YOUR_USERNAME/design-to-data.git`
3. Install dependencies: `npm install`
4. Create a branch: `git checkout -b feature/your-feature-name`

## Development Workflow

1. Make your changes
2. Run tests: `npm test`
3. Build the plugin: `npm run build`
4. Test manually in Figma using the development plugin
5. Commit your changes with clear commit messages
6. Push to your fork
7. Open a Pull Request

## Code Style

- Use TypeScript for all code
- Follow existing code formatting
- Add tests for new features
- Keep functions focused and well-documented

## Testing

We use Vitest for testing with three types of tests:

- **Unit tests** (`tests/unit/`) - Test individual functions and classes
- **Property-based tests** (`tests/properties/`) - Test invariants using fast-check
- **Integration tests** (`tests/integration/`) - Test the full extraction pipeline

Run tests with:
```bash
npm test              # Run all tests once
npm run test:watch    # Run tests in watch mode
```

## Pull Request Guidelines

- Keep PRs focused on a single feature or fix
- Update documentation if needed
- Add tests for new functionality
- Ensure all tests pass
- Write clear PR descriptions explaining the changes

## Reporting Issues

- Use the GitHub issue tracker
- Provide clear reproduction steps
- Include Figma file examples if relevant
- Specify your environment (OS, Figma version, etc.)

## Questions?

Feel free to open an issue for questions or discussions!
