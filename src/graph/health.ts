
import type {
  RepositoryGraph,
} from "../types/graph.js";

export function analyzeHealth(
  graph: RepositoryGraph
) {
  const total = Math.max(
    graph.nodes.length,
    1
  );

  const circularFiles =
    graph.nodes.filter(
      (node) => node.isCircular
    ).length;

  const highlyConnected =
    graph.nodes.filter(
      (node) =>
        node.inDegree + node.outDegree > 15
    );

  const unresolved =
    graph.stats.unresolvedDependencies;

  const totalImports = graph.nodes.reduce(
    (sum, node) =>
      sum + node.dependencies.length,
    0
  );

  const penalties = {
    circular:
      (circularFiles / total) * 35,

    unresolved:
      Math.min(
        1,
        unresolved / Math.max(totalImports, 1)
      ) * 25,

    parsing:
      Math.min(
        1,
        graph.stats.failedFiles / total
      ) * 25,

    coupling:
      (highlyConnected.length / total) * 15,
  };

  const score = Math.max(
    0,
    Math.round(
      100 -
        Object.values(penalties).reduce(
          (sum, value) => sum + value,
          0
        )
    )
  );

  return {
    score,

    grade:
      score >= 90 ? "A" :
      score >= 80 ? "B" :
      score >= 70 ? "C" :
      score >= 60 ? "D" : "F",

    penalties,
    circularFiles,

    hotspots: highlyConnected
      .map((node) => ({
        id: node.id,
        connections:
          node.inDegree + node.outDegree,
      }))
      .sort(
        (a, b) =>
          b.connections - a.connections
      )
      .slice(0, 10),
  };
}
