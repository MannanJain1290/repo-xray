
import {
  useEffect,
  useState,
} from "react";

import { api } from "../api/client";

import type {
  RepositoryGraph,
} from "../types/graph";

export function useRepository() {
  const [graph, setGraph] =
    useState<RepositoryGraph | null>(null);

  const [loading, setLoading] =
    useState(true);

  const [error, setError] =
    useState<string | null>(null);

  const [connected, setConnected] =
    useState(false);

  const [lastUpdated, setLastUpdated] =
    useState<Date | null>(null);

  useEffect(() => {
    let active = true;
    let requestId = 0;

    async function refresh() {
      const id = ++requestId;

      try {
        const data = await api.getGraph();

        if (active && id === requestId) {
          setGraph(data);
          setError(null);
          setLastUpdated(new Date());
        }
      } catch (error) {
        if (active && id === requestId) {
          setError(String(error));
        }
      } finally {
        if (active && id === requestId) {
          setLoading(false);
        }
      }
    }

    void refresh();

    const events = new EventSource(
      "/api/events"
    );

    events.addEventListener(
      "connected",
      () => {
        setConnected(true);
        void refresh();
      }
    );

    events.addEventListener(
      "graph-update",
      () => {
        void refresh();
      }
    );

    events.onerror = () => {
      setConnected(false);
    };

    return () => {
      active = false;
      events.close();
    };
  }, []);

  return {
    graph,
    loading,
    error,
    connected,
    lastUpdated,
  };
}
