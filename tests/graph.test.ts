
import { describe, it, expect } from "vitest";

import {
  detectCircularDependencies,
} from "../src/graph/cycles.js";

import {
  analyzeImpact,
} from "../src/graph/impact.js";

describe("Circular Dependency Detection", () => {
  it("detects a three-node cycle", () => {
    const cycles = detectCircularDependencies({
      A: ["B"],
      B: ["C"],
      C: ["A"],
    });

    expect(cycles).toHaveLength(1);

    expect(cycles[0].files)
      .toEqual(["A", "B", "C"]);
  });

  it("returns no cycles for a DAG", () => {
    const cycles = detectCircularDependencies({
      A: ["B"],
      B: ["C"],
      C: [],
    });

    expect(cycles).toHaveLength(0);
  });

  it("detects self-imports", () => {
    const cycles = detectCircularDependencies({
      A: ["A"],
    });

    expect(cycles).toHaveLength(1);
    expect(cycles[0].files).toEqual(["A"]);
  });

  it("detects multiple independent cycles", () => {
    const cycles = detectCircularDependencies({
      A: ["B"],
      B: ["A"],
      C: ["D"],
      D: ["C"],
      E: [],
    });

    expect(cycles).toHaveLength(2);
  });

  it("handles an empty graph", () => {
    expect(
      detectCircularDependencies({})
    ).toEqual([]);
  });
});

describe("Change Impact Analysis", () => {
  it("finds direct and indirect dependents", () => {
    const result = analyzeImpact("C", {
      A: [],
      B: ["A"],
      C: ["B"],
    });

    expect(result.directDependents)
      .toEqual(["B"]);

    expect(result.indirectDependents)
      .toEqual(["A"]);

    expect(result.totalAffected).toBe(2);
    expect(result.maxDepth).toBe(2);
  });

  it("handles circular dependencies safely", () => {
    const result = analyzeImpact("A", {
      A: ["C"],
      B: ["A"],
      C: ["B"],
    });

    expect(result.totalAffected).toBe(2);

    expect(result.affectedFiles)
      .not.toContain("A");
  });

  it("handles isolated files", () => {
    const result = analyzeImpact("A", {
      A: [],
    });

    expect(result.totalAffected).toBe(0);
    expect(result.maxDepth).toBe(0);
  });

  it("throws for unknown files", () => {
    expect(() =>
      analyzeImpact("missing", {
        A: [],
      })
    ).toThrow();
  });

  it("uses the shortest dependency distance", () => {
    const result = analyzeImpact("D", {
      A: [],
      B: ["A"],
      C: ["A"],
      D: ["B", "C", "A"],
    });

    expect(result.distances["A"]).toBe(1);

    expect(result.totalAffected).toBe(3);
  });

  it("handles a deep graph without stack overflow", () => {
  const adjacency: Record<string, string[]> =
    Object.create(null);

  const total = 20000;

  for (let i = 0; i < total; i++) {
    adjacency[`file-${i}`] =
      i === total - 1
        ? []
        : [`file-${i + 1}`];
  }

  expect(
    detectCircularDependencies(adjacency)
  ).toEqual([]);
  });
});
