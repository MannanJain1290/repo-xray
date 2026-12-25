
import {
  describe,
  it,
  expect,
} from "vitest";

import {
  findDependencyPath,
} from "../src/graph/pathfinder.js";

describe("Dependency Path Finder", () => {
  const graph = {
    A: ["B", "C"],
    B: ["D"],
    C: ["E"],
    D: ["E"],
    E: [],
  };

  it("finds the shortest path", () => {
    const result = findDependencyPath(
      "A", "E", graph
    );

    expect(result.found).toBe(true);

    expect(result.path).toEqual([
      "A", "C", "E",
    ]);

    expect(result.distance).toBe(2);
  });

  it("handles unreachable targets", () => {
    expect(
      findDependencyPath("E", "A", graph)
        .found
    ).toBe(false);
  });

  it("handles identical source and target", () => {
    expect(
      findDependencyPath("A", "A", graph)
        .distance
    ).toBe(0);
  });

  it("handles circular dependencies", () => {
    const circular = {
      A: ["B"],
      B: ["C"],
      C: ["A"],
    };

    expect(
      findDependencyPath(
        "A", "C", circular
      ).path
    ).toEqual(["A", "B", "C"]);
  });

  it("terminates when a cycle has no target", () => {
    const circular = {
      A: ["B"],
      B: ["A"],
    };

    expect(
      findDependencyPath(
        "A", "Z", circular
      ).found
    ).toBe(false);
  });
});
