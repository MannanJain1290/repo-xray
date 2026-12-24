
import {
  Search,
  FileCode,
  AlertTriangle,
} from "lucide-react";

import type {
  GraphNode,
} from "../types/graph";

interface Props {
  nodes: GraphNode[];
  selectedId: string | null;
  search: string;
  onSearch: (value: string) => void;
  onSelect: (id: string) => void;
}

export function Sidebar({
  nodes,
  selectedId,
  search,
  onSearch,
  onSelect,
}: Props) {
  return (
    <aside className="sidebar">
      <h2>File Explorer</h2>

      <div className="search-box">
        <Search size={16} />

        <input
          placeholder="Search files..."
          value={search}
          onChange={(event) =>
            onSearch(event.target.value)
          }
        />
      </div>

      <p className="muted">
        {nodes.length} matching files
      </p>

      <div className="file-list">
        {nodes.map((node) => (
          <button
            key={node.id}
            className={
              selectedId === node.id
                ? "file-item selected"
                : "file-item"
            }
            onClick={() => onSelect(node.id)}
            title={node.path}
          >
            <FileCode size={16} />

            <span>{node.path}</span>

            {node.isCircular && (
              <AlertTriangle
                size={14}
                color="#f87171"
              />
            )}
          </button>
        ))}

        {nodes.length === 0 && (
          <p className="muted">
            No matching files.
          </p>
        )}
      </div>
    </aside>
  );
}
