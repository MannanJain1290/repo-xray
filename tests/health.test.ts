
import { describe, it, expect } from "vitest";

import { analyzeHealth } from "../src/graph/health.js";

import type {
  RepositoryGraph,
} from "../src/types/graph.js";

function createGraph(circular = false) {
  return {
    nodes: [
      {
        id: "a.ts",
        isCircular: circular,
        inDegree: 1,
        outDegree: 1,
        dependencies: [],
      },
    ],

    stats: {
      unresolvedDependencies: 0,
      failedFiles: 0,
    },
  } as unknown as RepositoryGraph;
}

describe("Repository Health", () => {
  it("returns 100 for a clean graph", () => {
    const result = analyzeHealth(createGraph());

    expect(result.score).toBe(100);
    expect(result.grade).toBe("A");
  });

  it("penalizes circular files", () => {
    const result = analyzeHealth(
      createGraph(true)
    );

    expect(result.score).toBe(65);
  });

  it("keeps the score within valid bounds", () => {
    const result = analyzeHealth(
      createGraph(true)
    );

    expect(result.score).toBeGreaterThanOrEqual(0);
    expect(result.score).toBeLessThanOrEqual(100);
  });
});
