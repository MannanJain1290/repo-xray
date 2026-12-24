
import {
  useMemo,
  useRef,
  useState,
} from "react";

import { Header } from "./components/Header";
import { StatsBar } from "./components/StatsBar";
import { Sidebar } from "./components/Sidebar";
import { GraphView } from "./components/GraphView";
import { FileDetails } from "./components/FileDetails";

import { useRepository } from "./hooks/useRepository";
import { api } from "./api/client";

import type {
  ImpactResult,
} from "./types/graph";

import "./App.css";

type Filter =
  | "all"
  | "circular"
  | "isolated";

export default function App() {
  const { graph, loading, error } =
    useRepository();

  const [selectedId, setSelectedId] =
    useState<string | null>(null);

  const [search, setSearch] =
    useState("");

  const [filter, setFilter] =
    useState<Filter>("all");

  const [impact, setImpact] =
    useState<ImpactResult | null>(null);

  const [impactLoading, setImpactLoading] =
    useState(false);

  const [impactError, setImpactError] =
    useState<string | null>(null);

  const requestId = useRef(0);

  const visibleNodes = useMemo(() => {
    if (!graph) return [];

    return graph.nodes.filter((node) => {
      const matchesSearch = node.path
        .toLowerCase()
        .includes(search.toLowerCase());

      const matchesFilter =
        filter === "all" ||
        (filter === "circular" &&
          node.isCircular) ||
        (filter === "isolated" &&
          node.isIsolated);

      return matchesSearch && matchesFilter;
    });
  }, [graph, search, filter]);

  const visibleIds = useMemo(
    () =>
      new Set(
        visibleNodes.map((node) => node.id)
      ),
    [visibleNodes]
  );

  const selectedFile =
    graph?.nodes.find(
      (node) => node.id === selectedId
    ) ?? null;

  function clearImpact() {
    requestId.current++;

    setImpact(null);
    setImpactLoading(false);
    setImpactError(null);
  }

  function selectFile(id: string | null) {
    clearImpact();
    setSelectedId(id);
  }

  async function analyzeChangeImpact() {
    if (!selectedId) return;

    const currentRequest = ++requestId.current;

    setImpactLoading(true);
    setImpactError(null);

    try {
      const result =
        await api.getImpact(selectedId);

      if (currentRequest !== requestId.current) {
        return;
      }

      setImpact(result);
      setFilter("all");
      setSearch("");
    } catch (error) {
      if (currentRequest === requestId.current) {
        setImpactError(
          error instanceof Error
            ? error.message
            : "Impact analysis failed"
        );
      }
    } finally {
      if (currentRequest === requestId.current) {
        setImpactLoading(false);
      }
    }
  }

  if (loading) {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <h2>Loading repository graph...</h2>
      </div>
    );
  }

  if (error || !graph) {
    return (
      <div className="center-screen">
        <h2>Unable to load repository</h2>

        <p>{error}</p>

        <button
          onClick={() =>
            window.location.reload()
          }
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="app">
      <Header
        repositoryName={graph.repositoryName}
      />

      <StatsBar stats={graph.stats} />

      <div className="filter-bar">
        {(
          ["all", "circular", "isolated"] as const
        ).map((item) => (
          <button
            key={item}
            className={
              filter === item ? "active" : ""
            }
            onClick={() => setFilter(item)}
          >
            {item === "all"
              ? "All Files"
              : item === "circular"
                ? "Circular Files"
                : "Isolated Files"}
          </button>
        ))}

        <span className="muted">
          Showing {visibleNodes.length} of{" "}
          {graph.nodes.length} files
        </span>
      </div>

      {impactError && (
        <p className="error-banner">
          {impactError}
        </p>
      )}

      <main className="workspace">
        <Sidebar
          nodes={visibleNodes}
          selectedId={selectedId}
          search={search}
          onSearch={setSearch}
          onSelect={selectFile}
        />

        <GraphView
          graph={graph}
          selectedId={selectedId}
          visibleIds={visibleIds}
          impact={impact}
          onSelect={selectFile}
        />

        <FileDetails
          file={selectedFile}
          graph={graph}
          impact={impact}
          impactLoading={impactLoading}
          onImpact={analyzeChangeImpact}
          onClearImpact={clearImpact}
          onSelect={selectFile}
          onClose={() => selectFile(null)}
        />
      </main>

      <footer className="footer">
        <span>Repo X-Ray</span>

        <span>
          {graph.stats.failedFiles} parse errors
          {" · "}
          {graph.stats.unresolvedDependencies}
          {" unresolved imports"}
        </span>

        <span>Local repository analysis</span>
      </footer>
    </div>
  );
}
