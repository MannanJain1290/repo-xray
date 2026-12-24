
import { describe, it, expect } from "vitest";
import path from "node:path";

import {
  scanRepository,
} from "../src/scanner/scanner.js";

import {
  parseRepository,
} from "../src/parser/parser.js";

import {
  buildGraph,
} from "../src/graph/builder.js";

async function analyzeExample(name: string) {
  const scanned = await scanRepository({
    rootDir: path.resolve("examples", name),
    port: 3000,
    open: false,
    ignore: [],
    verbose: false,
  });

  const parsed = await parseRepository(scanned);

  return buildGraph(scanned, parsed);
}

describe("Graph Builder", () => {
  it("builds the sample repository graph", async () => {
    const graph = await analyzeExample(
      "sample-project"
    );

    expect(graph.nodes).toHaveLength(4);
    expect(graph.edges).toHaveLength(3);

    expect(graph.stats.circularGroups).toBe(0);
    expect(graph.stats.isolatedFiles).toBe(0);
  });

  it("marks circular nodes and edges", async () => {
    const graph = await analyzeExample(
      "circular-project"
    );

    expect(graph.cycles).toHaveLength(1);

    expect(graph.stats.circularFiles).toBe(3);

    expect(
      graph.nodes.every((node) => node.isCircular)
    ).toBe(true);

    expect(
      graph.edges.every((edge) => edge.isCircular)
    ).toBe(true);
  });
});
