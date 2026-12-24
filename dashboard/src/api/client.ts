
import type {
  ApiResponse,
  RepositoryGraph,
  GraphNode,
  GraphStats,
  ImpactResult,
  CircularDependency,
} from "../types/graph";

async function request<T>(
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
      result.error ?? "API request failed"
    );
  }

  return result.data;
}

export const api = {
  getGraph: () =>
    request<RepositoryGraph>("/graph"),

  getStats: () =>
    request<GraphStats>("/stats"),

  getCycles: () =>
    request<CircularDependency[]>("/cycles"),

  getFile: (id: string) =>
    request<GraphNode>(
      `/file?id=${encodeURIComponent(id)}`
    ),

  getImpact: (id: string) =>
    request<ImpactResult>(
      `/impact?id=${encodeURIComponent(id)}`
    ),

  search: (query: string) =>
    request<GraphNode[]>(
      `/search?q=${encodeURIComponent(query)}`
    ),
};
