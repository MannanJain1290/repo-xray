
import dagre from "@dagrejs/dagre";

import {
  Position,
} from "@xyflow/react";

import type {
  Node,
  Edge,
} from "@xyflow/react";

export function layoutGraph(
  nodes: Node[],
  edges: Edge[],
  direction: "TB" | "LR" = "TB"
): Node[] {
  const graph = new dagre.graphlib.Graph();

  graph.setDefaultEdgeLabel(() => ({}));

  graph.setGraph({
    rankdir: direction,
    nodesep: 60,
    ranksep: 100,
    marginx: 30,
    marginy: 30,
  });

  const width = 200;
  const height = 60;

  for (const node of nodes) {
    graph.setNode(node.id, {
      width,
      height,
    });
  }

  for (const edge of edges) {
    graph.setEdge(
      edge.source,
      edge.target
    );
  }

  dagre.layout(graph);

  return nodes.map((node) => {
    const position = graph.node(node.id);

    return {
      ...node,

      sourcePosition:
        direction === "LR"
          ? Position.Right
          : Position.Bottom,

      targetPosition:
        direction === "LR"
          ? Position.Left
          : Position.Top,

      position: {
        x: position.x - width / 2,
        y: position.y - height / 2,
      },
    };
  });
}
