
import type {
  Dependency,
  DependencyKind,
} from "./parser.js";

import type {
  SupportedLanguage,
} from "./scanner.js";

export interface GraphNode {
  id: string;
  name: string;
  path: string;
  folder: string;
  extension: string;
  language: SupportedLanguage;
  size: number;
  lines: number;

  exports: string[];
  dependencies: Dependency[];

  inDegree: number;
  outDegree: number;

  isCircular: boolean;
  isIsolated: boolean;

  parseError: string | null;
}

export interface GraphEdge {
  id: string;
  source: string;
  target: string;
  kinds: DependencyKind[];
  imports: string[];
  count: number;
  isCircular: boolean;
}

export interface CircularDependency {
  id: string;
  files: string[];
  size: number;
}

export interface ImpactResult {
  fileId: string;
  directDependents: string[];
  indirectDependents: string[];
  affectedFiles: string[];
  totalAffected: number;
  maxDepth: number;
  distances: Record<string, number>;
}

export interface GraphStats {
  totalFiles: number;
  totalEdges: number;
  totalLines: number;
  totalSize: number;

  circularGroups: number;
  circularFiles: number;
  isolatedFiles: number;

  externalDependencies: number;
  unresolvedDependencies: number;
  failedFiles: number;

  density: number;
  duration: number;
}

export interface RepositoryGraph {
  rootDir: string;
  repositoryName: string;

  nodes: GraphNode[];
  edges: GraphEdge[];

  adjacency: Record<string, string[]>;
  reverseAdjacency: Record<string, string[]>;

  cycles: CircularDependency[];

  stats: GraphStats;
}
