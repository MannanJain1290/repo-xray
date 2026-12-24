
import type {
  RepositoryGraph,
} from "../types/graph.js";

export function printGraphSummary(
  graph: RepositoryGraph
): void {
  console.log("\nGraph Analysis");
  console.log("--------------------------------");

  console.table({
    "Total nodes": graph.stats.totalFiles,
    "Total edges": graph.stats.totalEdges,
    "Circular groups": graph.stats.circularGroups,
    "Circular files": graph.stats.circularFiles,
    "Isolated files": graph.stats.isolatedFiles,
    "Graph density":
      `${(graph.stats.density * 100).toFixed(2)}%`,
    "Build duration":
      `${graph.stats.duration} ms`,
  });

  if (graph.cycles.length > 0) {
    console.log("\nCircular Dependency Groups:");

    for (const cycle of graph.cycles) {
      console.log(
        `\n${cycle.id} (${cycle.size} files)`
      );

      for (const file of cycle.files) {
        console.log(`  - ${file}`);
      }
    }
  }

  const importantFiles = [...graph.nodes]
    .sort((a, b) => b.inDegree - a.inDegree)
    .filter((node) => node.inDegree > 0)
    .slice(0, 5);

  if (importantFiles.length > 0) {
    console.log("\nMost Imported Files:");

    console.table(
      importantFiles.map((node) => ({
        File: node.path,
        Dependents: node.inDegree,
        Dependencies: node.outDegree,
      }))
    );
  }
}
