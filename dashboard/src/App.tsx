
import {
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import { Header } from "./components/Header";
import { StatsBar } from "./components/StatsBar";
import { Sidebar } from "./components/Sidebar";
import { GraphView } from "./components/GraphView";
import { FileDetails } from "./components/FileDetails";
import { AdvancedTools } from "./components/AdvancedTools";

import { useRepository } from "./hooks/useRepository";
import { api } from "./api/client";

import type { ImpactResult } from "./types/graph";

import "./App.css";

type Filter =
  | "all"
  | "circular"
  | "isolated";

export default function App() {
  const {
    graph,
    loading,
    error,
    connected,
    lastUpdated,
  } = useRepository();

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

  // Advanced tools view
  const [advanced, setAdvanced] =
    useState(false);

  const requestId = useRef(0);

  // Invalidate outdated impact analysis
  // whenever the repository graph changes.
  useEffect(() => {
    requestId.current++;

    setImpact(null);
    setImpactLoading(false);
    setImpactError(null);

    // Clear selection if the selected file
    // no longer exists.
    setSelectedId((currentId) => {
      if (
        currentId &&
        graph?.nodes.some(
          (node) => node.id === currentId
        )
      ) {
        return currentId;
      }

      return null;
    });
  }, [graph]);

  // Filter repository files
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

  // Clear impact analysis
  function clearImpact() {
    requestId.current++;

    setImpact(null);
    setImpactLoading(false);
    setImpactError(null);
  }

  // Select a repository file
  function selectFile(id: string | null) {
    clearImpact();
    setSelectedId(id);
  }

  // Navigate from advanced tools
  // to the dependency graph
  function selectFromAdvanced(id: string) {
    setFilter("all");
    setSearch("");
    selectFile(id);
    setAdvanced(false);
  }

  // Analyze potential change impact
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

  // Loading state
  if (loading) {
    return (
      <div className="center-screen">
        <div className="spinner" />
        <h2>Loading repository graph...</h2>
      </div>
    );
  }

  // Error state
  if (!graph) {
    return (
      <div className="center-screen">
        <h2>Unable to load repository</h2>

        <p>{error ?? "Repository unavailable"}</p>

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
        {/* File filters */}
        {(
          ["all", "circular", "isolated"] as const
        ).map((item) => (
          <button
            key={item}
            className={
              !advanced && filter === item
                ? "active"
                : ""
            }
            onClick={() => {
              setFilter(item);
              setAdvanced(false);
            }}
          >
            {item === "all"
              ? "All Files"
              : item === "circular"
                ? "Circular Files"
                : "Isolated Files"}
          </button>
        ))}

        {/* Advanced tools toggle */}
        <button
          className={advanced ? "active" : ""}
          onClick={() =>
            setAdvanced((current) => !current)
          }
        >
          {advanced
            ? "Dependency Graph"
            : "Advanced Tools"}
        </button>

        <span className="muted">
          {advanced
            ? "Repository intelligence"
            : `Showing ${visibleNodes.length} of ${graph.nodes.length} files`}
        </span>
      </div>

      {/* Preserve existing graph
          if live refresh fails */}
      {error && (
        <p className="error-banner">
          Unable to refresh repository: {error}.
          Showing last available graph.
        </p>
      )}

      {impactError && !advanced && (
        <p className="error-banner">
          {impactError}
        </p>
      )}

      {/* Large repository performance warning */}
      {graph.nodes.length > 1000 && !advanced && (
        <div className="performance-warning">
          <span>
            Large repository detected ({graph.nodes.length.toLocaleString()} files).
            Explore folder architecture for a simplified view.
          </span>

          <button onClick={() => setAdvanced(true)}>
            Explore Folder Architecture
          </button>
        </div>
      )}

      {/* Switch between advanced tools
          and the dependency graph */}
      {advanced ? (
  <AdvancedTools
          key={lastUpdated?.getTime() ?? 0}
          graph={graph}
          onSelect={selectFromAdvanced}
        />
      ) : (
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
      )}

      <footer className="footer">
        <span>Repo X-Ray</span>

        <span>
          {graph.stats.failedFiles} parse errors
          {" · "}
          {graph.stats.unresolvedDependencies}
          {" unresolved imports"}
        </span>

        {/* Live server connection status */}
        <span
          style={{
            color: connected
              ? "#34d399"
              : "#f87171",
          }}
        >
          {connected
            ? "● Server connected"
            : "● Disconnected"}

          {lastUpdated &&
            ` · Updated ${lastUpdated.toLocaleTimeString()}`}
        </span>

        <span>Local repository analysis</span>
      </footer>
    </div>
  );
}
