
import type {
  RepositoryGraph,
} from "../types/graph.js";

export function buildArchitecture(
  graph: RepositoryGraph,
  depth = 2
) {
  const folders = new Map<
    string,
    {
      id: string;
      fileCount: number;
      files: string[];
    }
  >();

  const fileToFolder =
    new Map<string, string>();

  for (const node of graph.nodes) {
    const parts = node.id
      .replace(/\\/g, "/")
      .split("/");

    parts.pop();

    const folder =
      parts.slice(0, depth).join("/") ||
      "(root)";

    fileToFolder.set(node.id, folder);

    if (!folders.has(folder)) {
      folders.set(folder, {
        id: folder,
        fileCount: 0,
        files: [],
      });
    }

    const entry = folders.get(folder)!;

    entry.fileCount++;
    entry.files.push(node.id);
  }

  const edges = new Map<
    string,
    {
      id: string;
      source: string;
      target: string;
      weight: number;
    }
  >();

  for (const edge of graph.edges) {
    const source =
      fileToFolder.get(edge.source);

    const target =
      fileToFolder.get(edge.target);

    if (
      !source ||
      !target ||
      source === target
    ) {
      continue;
    }

    const id = JSON.stringify([
      source,
      target,
    ]);

    if (!edges.has(id)) {
      edges.set(id, {
        id,
        source,
        target,
        weight: 0,
      });
    }

    edges.get(id)!.weight++;
  }

  return {
    nodes: [...folders.values()],
    edges: [...edges.values()],
  };
}
