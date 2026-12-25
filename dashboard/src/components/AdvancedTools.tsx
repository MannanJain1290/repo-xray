
import {
  useEffect,
  useState,
} from "react";

import type {
  RepositoryGraph,
  ApiResponse,
} from "../types/graph";

import {
  ReactFlow,
  Background,
  Controls,
  MarkerType,
} from "@xyflow/react";

import type {
  Node,
  Edge,
} from "@xyflow/react";

import { layoutGraph } from "../utils/layout";

interface PathResult {
  found: boolean;
  path: string[];
  distance: number;
}

interface HealthResult {
  score: number;
  grade: string;
  circularFiles: number;
  hotspots: {
    id: string;
    connections: number;
  }[];
}

interface Architecture {
  nodes: {
    id: string;
    fileCount: number;
  }[];

  edges: {
    id: string;
    source: string;
    target: string;
    weight: number;
  }[];
}

async function fetchData<T>(
  endpoint: string
): Promise<T> {
  const response = await fetch(
    `/api${endpoint}`
  );

  const result: ApiResponse<T> =
    await response.json();

  if (
    !response.ok ||
    !result.success ||
    result.data === undefined
  ) {
    throw new Error(
      result.error ?? "Request failed"
    );
  }

  return result.data;
}

export function AdvancedTools({
  graph,
  onSelect,
}: {
  graph: RepositoryGraph;
  onSelect: (id: string) => void;
}) {
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const [path, setPath] =
    useState<PathResult | null>(null);

  const [health, setHealth] =
    useState<HealthResult | null>(null);

  const [architecture, setArchitecture] =
    useState<Architecture | null>(null);

  const [error, setError] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  useEffect(() => {
    let active = true;

    setPath(null);
    setArchitecture(null);
    setHealth(null);

    fetchData<HealthResult>("/quality")
      .then((data) => {
        if (active) setHealth(data);
      })
      .catch((error) => {
        if (active) setError(String(error));
      });

    return () => {
      active = false;
    };
  }, [graph]);

  async function findPath() {
    setError("");
    setPath(null);
    setLoading(true);

    try {
      const query = new URLSearchParams({
        from,
        to,
      });

      setPath(
        await fetchData<PathResult>(
          `/path?${query}`
        )
      );
    } catch (error) {
      setError(String(error));
    } finally {
      setLoading(false);
    }
  }

  async function loadArchitecture() {
    setError("");
    setLoading(true);

    try {
      setArchitecture(
        await fetchData<Architecture>(
          "/architecture"
        )
      );
    } catch (error) {
      setError(String(error));
    } finally {
      setLoading(false);
    }
  }

  const folderEdges: Edge[] =
    architecture?.edges.map((edge) => ({
      ...edge,
      label: String(edge.weight),
      markerEnd: {
        type: MarkerType.ArrowClosed,
      },
    })) ?? [];

  const folderNodes: Node[] =
    architecture
      ? layoutGraph(
          architecture.nodes.map((folder) => ({
            id: folder.id,
            position: { x: 0, y: 0 },
            data: {
              label:
                `${folder.id} (${folder.fileCount} files)`,
            },
            style: {
              width: 200,
              height: 60,
            },
          })),
          folderEdges
        )
      : [];

  return (
    <div className="advanced-tools">
      <section>
        <h2>Repository Health</h2>

        {health && (
          <>
            <strong className="health-score">
              {health.score}/100
            </strong>

            <p>Grade: {health.grade}</p>

            <p>
              Circular files:
              {" "}{health.circularFiles}
            </p>

            <h3>Dependency Hotspots</h3>

            {health.hotspots.map((file) => (
              <button
                key={file.id}
                onClick={() => onSelect(file.id)}
              >
                {file.id} ({file.connections})
              </button>
            ))}
          </>
        )}
      </section>

      <section>
        <h2>Dependency Path Finder</h2>

        <select
          value={from}
          onChange={(e) => {
            setFrom(e.target.value);
            setPath(null);
          }}
        >
          <option value="">
            Source file
          </option>

          {graph.nodes.map((node) => (
            <option
              key={node.id}
              value={node.id}
            >
              {node.id}
            </option>
          ))}
        </select>

        <select
          value={to}
          onChange={(e) => {
            setTo(e.target.value);
            setPath(null);
          }}
        >
          <option value="">
            Target file
          </option>

          {graph.nodes.map((node) => (
            <option
              key={node.id}
              value={node.id}
            >
              {node.id}
            </option>
          ))}
        </select>

        <button
          disabled={!from || !to || loading}
          onClick={findPath}
        >
          Find Shortest Path
        </button>

        {path && (
          path.found ? (
            <div>
              <p>
                Distance: {path.distance}
              </p>

              {path.path.map((id) => (
                <button
                  key={id}
                  onClick={() => onSelect(id)}
                >
                  {id}
                </button>
              ))}
            </div>
          ) : (
            <p>No dependency path found.</p>
          )
        )}
      </section>

      <section>
        <h2>Folder Architecture</h2>

        <button
          disabled={loading}
          onClick={loadArchitecture}
        >
          Generate Architecture
        </button>

        {architecture && (
          <div style={{ height: 400 }}>
            <ReactFlow
              nodes={folderNodes}
              edges={folderEdges}
              nodesDraggable={false}
              nodesConnectable={false}
              fitView
              className="dark"
              style={{ background: "#0f172a" }}
            >
              <Background color="#334155" />
              <Controls />
            </ReactFlow>
          </div>
        )}
      </section>

      <section>
        <h2>Circular Dependency Explorer</h2>

        <p>
          {graph.cycles.length} circular groups
        </p>

        {graph.nodes
          .filter((node) => node.isCircular)
          .map((node) => (
            <button
              key={node.id}
              onClick={() => onSelect(node.id)}
            >
              {node.id}
            </button>
          ))}
      </section>

      <section>
        <h2>Export Repository</h2>

        <a
          href="/api/export/json"
          download
        >
          Download JSON
        </a>

        <a
          href="/api/export/mermaid"
          download
        >
          Download Mermaid
        </a>
      </section>

      {error && (
        <p className="danger-text">{error}</p>
      )}
    </div>
  );
}
