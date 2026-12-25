import type {
  GraphNode,
  GraphEdge,
  GraphStats,
  RepositoryGraph,
} from "../src/types/graph.js";

export function createNode(
  id: string,
  overrides: Partial<GraphNode> = {}
): GraphNode {
  const normalized = id.replace(/\\/g, "/");
  const parts = normalized.split("/");
  const name = parts.pop() || id;

  return {
    id,
    name,
    path: id,
    folder: parts.join("/"),
    extension: ".ts",
    language: "typescript",
    size: 100,
    lines: 10,

    exports: [],
    dependencies: [],

    inDegree: 0,
    outDegree: 0,

    isCircular: false,
    isIsolated: false,

    parseError: null,

    ...overrides,
  };
}

export function createEdge(
  source: string,
  target: string,
  overrides: Partial<GraphEdge> = {}
): GraphEdge {
  return {
    id: JSON.stringify([source, target]),
    source,
    target,
    kinds: [],
    imports: [],
    count: 1,
    isCircular: false,

    ...overrides,
  };
}

export function createGraph(
  nodes: GraphNode[] = [],
  edges: GraphEdge[] = [],
  stats: Partial<GraphStats> = {}
): RepositoryGraph {
  const adjacency: Record<string, string[]> = {};
  const reverseAdjacency: Record<string, string[]> = {};

  for (const node of nodes) {
    adjacency[node.id] = [];
    reverseAdjacency[node.id] = [];
  }

  for (const edge of edges) {
    adjacency[edge.source]?.push(edge.target);
    reverseAdjacency[edge.target]?.push(edge.source);
  }

  return {
    rootDir: "/test-repo",
    repositoryName: "test-repo",

    nodes,
    edges,

    adjacency,
    reverseAdjacency,

    cycles: [],

    stats: {
      totalFiles: nodes.length,
      totalEdges: edges.length,

      totalLines: nodes.reduce(
        (sum, node) => sum + node.lines,
        0
      ),

      totalSize: nodes.reduce(
        (sum, node) => sum + node.size,
        0
      ),

      circularGroups: 0,

      circularFiles: nodes.filter(
        (node) => node.isCircular
      ).length,

      isolatedFiles: nodes.filter(
        (node) => node.isIsolated
      ).length,

      externalDependencies: 0,
      unresolvedDependencies: 0,
      failedFiles: 0,

      density: 0,
      duration: 0,

      ...stats,
    },
  };
}