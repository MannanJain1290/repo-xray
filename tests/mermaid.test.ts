
import { describe, it, expect } from "vitest";

import { exportMermaid } from "../src/export/mermaid.js";

import type {
  RepositoryGraph,
} from "../src/types/graph.js";

const graph = {
  nodes: [
    { id: "a.ts", isCircular: false },
    { id: "b.ts", isCircular: true },
  ],

  edges: [
    {
      source: "a.ts",
      target: "b.ts",
    },
  ],
} as unknown as RepositoryGraph;

describe("Mermaid Export", () => {
  it("generates a flowchart", () => {
    expect(exportMermaid(graph))
      .toContain("flowchart TD");
  });

  it("exports file nodes", () => {
    expect(exportMermaid(graph))
      .toContain('N0["a.ts"]');
  });

  it("exports dependency edges", () => {
    expect(exportMermaid(graph))
      .toContain("N0 --> N1");
  });

  it("styles circular files", () => {
    expect(exportMermaid(graph))
      .toContain("class N1 circular");
  });
});
