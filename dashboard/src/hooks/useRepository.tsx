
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

  useEffect(() => {
    let active = true;

    api.getGraph()
      .then((data) => {
        if (active) setGraph(data);
      })
      .catch((error: Error) => {
        if (active) setError(error.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return {
    graph,
    loading,
    error,
  };
}
