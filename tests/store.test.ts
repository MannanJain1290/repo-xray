
import { describe, it, expect, vi } from "vitest";

import { GraphStore } from "../src/server/store.js";

import type {
  RepositoryGraph,
} from "../src/types/graph.js";

const graph = {
  repositoryName: "test",
  nodes: [],
  edges: [],
} as unknown as RepositoryGraph;

describe("Graph Store", () => {
  it("stores the initial graph", () => {
    const store = new GraphStore(graph);

    expect(store.getGraph()).toBe(graph);
    expect(store.getVersion()).toBe(1);
  });

  it("increments the graph version", () => {
    const store = new GraphStore(graph);

    store.update(graph);

    expect(store.getVersion()).toBe(2);
  });

  it("emits update events", () => {
    const store = new GraphStore(graph);

    const listener = vi.fn();

    store.on("update", listener);
    store.update(graph);

    expect(listener).toHaveBeenCalledOnce();

    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        version: 2,
      })
    );
  });

  it("replaces the old graph", () => {
    const store = new GraphStore(graph);

    const updated = {
      ...graph,
      repositoryName: "updated",
    };

    store.update(updated);

    expect(store.getGraph()).toBe(updated);
  });
});
