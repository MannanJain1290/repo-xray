
import type { GraphEdge } from "../types/graph.js";

export function buildAdjacencyLists(
  nodeIds: string[],
  edges: GraphEdge[]
) {
  const adjacency: Record<string, string[]> =
    Object.create(null);

  const reverseAdjacency: Record<string, string[]> =
    Object.create(null);

  for (const id of nodeIds) {
    adjacency[id] = [];
    reverseAdjacency[id] = [];
  }

  for (const edge of edges) {
    adjacency[edge.source].push(edge.target);

    reverseAdjacency[edge.target].push(
      edge.source
    );
  }

  return {
    adjacency,
    reverseAdjacency,
  };
}

