# Repo X-Ray

**See through your codebase.**

Repo X-Ray is a local-first developer tool that transforms JavaScript and TypeScript repositories into interactive dependency graphs, helping developers understand unfamiliar codebases, detect architectural problems and analyze the potential impact of code changes.

## Features

- Interactive file-level dependency visualization
- Circular dependency detection using iterative Tarjan's algorithm
- Change impact analysis using Breadth-First Search
- Shortest dependency path finder
- Folder-level architecture visualization
- Repository health score and dependency hotspots
- Live filesystem monitoring
- JSON and Mermaid graph exports
- Search and dependency filtering
- Local browser-based dashboard
- CLI-only analysis

## Installation

Requires a supported Node.js version: Node.js 22.12+ within the Node 22 release line, or Node.js 24+.

```bash
npm install -g repo-xray
```

Alternatively, run without a global installation:

```bash
npx repo-xray .
```

## Quick Start

Navigate to your project directory:

```bash
cd my-project
repo-xray .
```

Repo X-Ray scans the repository, builds its dependency graph and launches an interactive dashboard in your browser.

## CLI Usage

```bash
repo-xray [directory] [options]
```

| Option | Description |
|---|---|
| `-p, --port <number>` | Set the preferred server port |
| `--no-open` | Do not automatically open the browser |
| `-i, --ignore <patterns...>` | Ignore additional file patterns |
| `-v, --verbose` | Enable detailed logging |
| `--cli-only` | Analyze without launching the dashboard |
| `--watch` | Monitor repository changes |
| `--json` | Output the analysis as JSON |
| `--impact <file>` | Analyze potential change impact |
| `--help` | Display available commands |
| `--version` | Display package version |

## Examples

Analyze a repository:

```bash
repo-xray ./my-project
```

Enable live monitoring:

```bash
repo-xray . --watch
```

Analyze change impact:

```bash
repo-xray . --impact src/utils/logger.ts
```

Export the repository graph:

```bash
repo-xray . --json > graph.json
```

Run without a browser dashboard:

```bash
repo-xray . --cli-only
```

## Supported Languages

JavaScript and TypeScript, including JSX, TSX, MJS, CJS, MTS and CTS.

## How It Works

1. Discover supported source files and apply ignore rules.
2. Parse source code into Abstract Syntax Trees using Babel.
3. Extract imports, exports and dependency relationships.
4. Resolve internal dependencies using filesystem and TypeScript module resolution.
5. Construct a directed dependency graph.
6. Detect circular dependencies and analyze potential change impact.
7. Serve the results through a local interactive dashboard.

## Technology Stack

**Backend:** Node.js, TypeScript, Express, Babel, Commander and Chokidar.

**Frontend:** React, Vite, React Flow, Dagre and Lucide.

**Algorithms:** Iterative Tarjan's strongly connected components algorithm, Breadth-First Search and adjacency-list graph representation.

## Privacy

Repository analysis runs locally. Repo X-Ray does not require a cloud service or upload repository source code as part of its analysis.

The dashboard server binds to the loopback interface.

## Limitations

- Currently supports JavaScript and TypeScript repositories.
- Computed dynamic imports may not be resolved.
- Complex bundler aliases and monorepo configurations may require additional support.
- Files exceeding the configured size limit are skipped.
- Live monitoring performs full repository rebuilds.
- Very large dependency graphs may require additional rendering time.
- Repository health scores are heuristic indicators, not comprehensive code-quality assessments.
- Change impact analysis identifies potential dependency-based impact, not guaranteed runtime behavior.

## Development

Clone the repository and install dependencies:

```bash
npm ci
npm --prefix dashboard ci
```

Build the complete project:

```bash
npm run build:all
```

Run automated tests:

```bash
npm test
```

Run the development CLI:

```bash
npm run dev -- . --watch
```

## Contributing

Bug reports, feature requests and contributions are welcome.

## License

MIT

## Author

Mannan Jain

## Screenshots

### Dependency Graph

![Dependency Graph](docs/screenshots/dependency-graph.png)

### Change Impact Analysis

![Impact Analysis](docs/screenshots/impact-analysis.png)

### Advanced Tools

![Advanced Tools](docs/screenshots/advanced-tools.png)

### Folder Architecture

![Folder Architecture](docs/screenshots/folder-architecture.png)