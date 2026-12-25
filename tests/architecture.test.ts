
import { describe, it, expect } from "vitest";

import { buildArchitecture } from "../src/graph/architecture.js";

import type {
  RepositoryGraph,
} from "../src/types/graph.js";

const graph = {
  nodes: [
    { id: "src/api/a.ts" },
    { id: "src/api/b.ts" },
    { id: "src/utils/c.ts" },
    { id: "index.ts" },
  ],

  edges: [
    {
      source: "src/api/a.ts",
      target: "src/api/b.ts",
    },
    {
      source: "src/api/a.ts",
      target: "src/utils/c.ts",
    },
    {
      source: "src/api/b.ts",
      target: "src/utils/c.ts",
    },
  ],
} as unknown as RepositoryGraph;

describe("Folder Architecture", () => {
  it("groups files into folders", () => {
    const result = buildArchitecture(graph, 2);

    expect(result.nodes).toHaveLength(3);
  });

  it("counts files correctly", () => {
    const result = buildArchitecture(graph, 2);

    const api = result.nodes.find(
      (node) => node.id === "src/api"
    );

    expect(api?.fileCount).toBe(2);
  });

  it("aggregates cross-folder edges", () => {
    const result = buildArchitecture(graph, 2);

    expect(result.edges).toHaveLength(1);
    expect(result.edges[0]?.weight).toBe(2);
  });

  it("supports different folder depths", () => {
    const result = buildArchitecture(graph, 1);

    expect(result.nodes).toHaveLength(2);
    expect(result.edges).toHaveLength(0);
  });

  it("handles empty repositories", () => {
    const result = buildArchitecture({
      nodes: [],
      edges: [],
    } as unknown as RepositoryGraph);

    expect(result.nodes).toEqual([]);
    expect(result.edges).toEqual([]);
  });
});
