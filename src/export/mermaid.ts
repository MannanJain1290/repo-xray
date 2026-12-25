
import type {
  RepositoryGraph,
} from "../types/graph.js";

export function exportMermaid(
  graph: RepositoryGraph
): string {
  const lines = ["flowchart TD"];

  const ids = new Map<string, string>();

  function escapeLabel(value: string) {
    return value
      .replace(/&/g, "&amp;")
      .replace(/"/g, "&quot;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/[\r\n]/g, " ");
  }

  graph.nodes.forEach((node, index) => {
    const id = `N${index}`;

    ids.set(node.id, id);

    lines.push(
      `  ${id}["${escapeLabel(node.id)}"]`
    );

    if (node.isCircular) {
      lines.push(`  class ${id} circular`);
    }
  });

  for (const edge of graph.edges) {
    const source = ids.get(edge.source);
    const target = ids.get(edge.target);

    if (source && target) {
      lines.push(
        `  ${source} --> ${target}`
      );
    }
  }

  lines.push(
    "  classDef circular fill:#fee2e2,stroke:#dc2626,color:#991b1b"
  );

  return lines.join("\n");
}
