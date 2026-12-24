
import {
  FileCode,
  Zap,
  X,
} from "lucide-react";

import type {
  GraphNode,
  RepositoryGraph,
  ImpactResult,
} from "../types/graph";

interface Props {
  file: GraphNode | null;
  graph: RepositoryGraph;
  impact: ImpactResult | null;
  impactLoading: boolean;
  onImpact: () => void;
  onClearImpact: () => void;
  onSelect: (id: string) => void;
  onClose: () => void;
}

export function FileDetails({
  file,
  graph,
  impact,
  impactLoading,
  onImpact,
  onClearImpact,
  onSelect,
  onClose,
}: Props) {
  if (!file) {
    return (
      <aside className="details-panel">
        <h2>File Details</h2>
        <p className="muted">
          Select a file to inspect its
          dependencies.
        </p>
      </aside>
    );
  }

  const dependencies =
    graph.adjacency[file.id] ?? [];

  const dependents =
    graph.reverseAdjacency[file.id] ?? [];

  return (
    <aside className="details-panel">
      <div className="panel-heading">
        <h2>File Details</h2>

        <button onClick={onClose}>
          <X size={16} />
        </button>
      </div>

      <div className="selected-file">
        <FileCode
          size={24}
          color="#38bdf8"
        />

        <h3>{file.name}</h3>
      </div>

      <p className="muted break-word">
        {file.path}
      </p>

      {file.isCircular && (
        <p className="danger-text">
          Circular dependency detected
        </p>
      )}

      {file.parseError && (
        <p className="danger-text">
          {file.parseError}
        </p>
      )}

      <div className="file-metrics">
        <div>
          <span>Lines</span>
          <strong>{file.lines}</strong>
        </div>

        <div>
          <span>Size</span>
          <strong>
            {(file.size / 1024).toFixed(1)} KB
          </strong>
        </div>

        <div>
          <span>Imports</span>
          <strong>{file.outDegree}</strong>
        </div>

        <div>
          <span>Dependents</span>
          <strong>{file.inDegree}</strong>
        </div>
      </div>

      <button
        className="impact-button"
        onClick={onImpact}
        disabled={impactLoading}
      >
        <Zap size={16} />

        {impactLoading
          ? "Analyzing..."
          : "Analyze Change Impact"}
      </button>

      {impact && (
        <section className="impact-result">
          <h3>Potential Change Impact</h3>

          <strong>
            {impact.totalAffected} affected files
          </strong>

          <p>
            Direct: {impact.directDependents.length}
          </p>

          <p>
            Indirect: {impact.indirectDependents.length}
          </p>

          <p>Depth: {impact.maxDepth}</p>

          {impact.affectedFiles.map((id) => (
            <button
              className="dependency-item"
              key={id}
              onClick={() => onSelect(id)}
            >
              {id}
            </button>
          ))}

          <button onClick={onClearImpact}>
            Clear Impact
          </button>
        </section>
      )}

      <h3>Dependencies ({dependencies.length})</h3>

      {dependencies.map((id) => (
        <button
          className="dependency-item"
          key={id}
          onClick={() => onSelect(id)}
        >
          {id}
        </button>
      ))}

      <h3>Dependents ({dependents.length})</h3>

      {dependents.map((id) => (
        <button
          className="dependency-item"
          key={id}
          onClick={() => onSelect(id)}
        >
          {id}
        </button>
      ))}

      <h3>Exports ({file.exports.length})</h3>

      {file.exports.map((name) => (
        <div className="export-item" key={name}>
          {name}
        </div>
      ))}

      <h3>External Imports</h3>

      {file.dependencies
        .filter((d) => d.status === "external")
        .map((dependency, index) => (
          <div
            className="export-item"
            key={index}
          >
            {dependency.source}
          </div>
        ))}

      <h3>Unresolved Imports</h3>

      {file.dependencies
        .filter((d) => d.status === "unresolved")
        .map((dependency, index) => (
          <div
            className="danger-text break-word"
            key={index}
          >
            {dependency.source}
          </div>
        ))}
    </aside>
  );
}
