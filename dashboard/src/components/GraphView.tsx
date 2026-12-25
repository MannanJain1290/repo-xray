
import {
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  ReactFlow,
  Background,
  Controls,
  MiniMap,
  MarkerType,
  useNodesState,
  useEdgesState,
} from "@xyflow/react";

import type {
  Node,
  Edge,
} from "@xyflow/react";

import "@xyflow/react/dist/style.css";

import { layoutGraph } from "../utils/layout";

import type {
  RepositoryGraph,
  ImpactResult,
} from "../types/graph";

interface Props {
  graph: RepositoryGraph;
  selectedId: string | null;
  visibleIds: Set<string>;
  impact: ImpactResult | null;
  onSelect: (id: string) => void;
}

export function GraphView({
  graph,
  selectedId,
  visibleIds,
  impact,
  onSelect,
}: Props) {
  const [direction, setDirection] =
    useState<"TB" | "LR">("TB");

  const [nodes, setNodes, onNodesChange] =
    useNodesState<Node>([]);

  const [edges, setEdges, onEdgesChange] =
    useEdgesState<Edge>([]);

  const layout = useMemo(() => {
    const initialNodes: Node[] =
      graph.nodes.map((file) => ({
        id: file.id,
        data: {
          label: file.name,
        },
        position: { x: 0, y: 0 },
        style: {
          width: 200,
          height: 60,
        },
      }));

    const initialEdges: Edge[] =
      graph.edges.map((edge) => ({
        id: edge.id,
        source: edge.source,
        target: edge.target,
        type: "smoothstep",
        markerEnd: {
          type: MarkerType.ArrowClosed,
        },
      }));

    return {
      nodes: layoutGraph(
        initialNodes,
        initialEdges,
        direction
      ),
      edges: initialEdges,
    };
  }, [graph, direction]);

  useEffect(() => {
    setNodes(layout.nodes);
    setEdges(layout.edges);
  }, [layout, setNodes, setEdges]);

  const fileMap = useMemo(
    () =>
      new Map(
        graph.nodes.map((file) => [
          file.id,
          file,
        ])
      ),
    [graph]
  );

  const edgeMap = useMemo(
    () =>
      new Map(
        graph.edges.map((edge) => [
          edge.id,
          edge,
        ])
      ),
    [graph]
  );

  const displayNodes = useMemo(
    () =>
      nodes.map((node) => {
        const file = fileMap.get(node.id);

        const distance =
          impact?.distances[node.id];

        const color =
          node.id === selectedId
            ? "#38bdf8"
            : distance === 1
              ? "#f87171"
              : distance !== undefined &&
                  distance > 1
                ? "#fbbf24"
                : file?.isCircular
                  ? "#f87171"
                  : file?.isIsolated
                    ? "#94a3b8"
                    : "#6366f1";

        return {
          ...node,
          hidden: !visibleIds.has(node.id),
          style: {
            ...node.style,
            background: "#121b2b",
            color: "#e2e8f0",
            border: `2px solid ${color}`,
            borderRadius: 8,
            fontSize: 12,
            opacity:
              impact &&
              distance === undefined
                ? 0.2
                : 1,
          },
        };
      }),
    [
      nodes,
      fileMap,
      selectedId,
      visibleIds,
      impact,
    ]
  );

  const displayEdges = useMemo(
    () =>
      edges.map((edge) => {
        const original = edgeMap.get(edge.id);

        const highlighted =
          impact &&
          impact.distances[edge.source] !==
            undefined &&
          impact.distances[edge.target] !==
            undefined;

        const color = original?.isCircular
          ? "#f87171"
          : highlighted
            ? "#fbbf24"
            : "#64748b";

        return {
          ...edge,
          hidden:
            !visibleIds.has(edge.source) ||
            !visibleIds.has(edge.target),

          animated:
            graph.nodes.length <= 1000 &&
            Boolean(original?.isCircular || highlighted
          ),

          style: {
            stroke: color,
            strokeWidth: highlighted ? 2.5 : 1.5,
            opacity:
              impact && !highlighted ? 0.15 : 1,
          },

          markerEnd: {
            type: MarkerType.ArrowClosed,
            color,
          },
        };
      }),
    [edges, edgeMap, visibleIds, impact]
  );

  return (
    <section className="graph-panel">
      <div className="graph-toolbar">
        <h2>Dependency Graph</h2>

        <button
          onClick={() =>
            setDirection((current) =>
              current === "TB" ? "LR" : "TB"
            )
          }
        >
          {direction === "TB"
            ? "Horizontal Layout"
            : "Vertical Layout"}
        </button>
      </div>

      <div className="graph-canvas">
        <ReactFlow
          nodes={displayNodes}
          edges={displayEdges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onNodeClick={(_, node) =>
            onSelect(node.id)
          }
          data-color-mode="dark"
          fitView
          minZoom={0.05}
          maxZoom={2}
          onlyRenderVisibleElements={graph.nodes.length > 1000}
          nodesConnectable={false}
          deleteKeyCode={null}
        >
          <Background
            color="#334155"
            gap={20}
          />

          <Controls />

          <MiniMap
            pannable
            zoomable
            nodeColor="#6366f1"
            maskColor="rgba(0,0,0,0.6)"
          />
        </ReactFlow>
      </div>

      <div className="graph-legend">
        <span>🔵 Selected</span>
        <span>🔴 Circular / Direct impact</span>
        <span>🟡 Indirect impact</span>
        <span>🟣 Source file</span>
      </div>
    </section>
  );
}
