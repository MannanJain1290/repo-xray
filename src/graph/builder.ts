
import path from "node:path";

import { buildAdjacencyLists } from "./adjacency.js";

import {
  detectCircularDependencies,
} from "./cycles.js";

import { logger } from "../utils/logger.js";

import type { ScanResult } from "../types/scanner.js";
import type { ParseResult } from "../types/parser.js";

import type {
  GraphNode,
  GraphEdge,
  RepositoryGraph,
} from "../types/graph.js";

export function buildGraph(
  scanResult: ScanResult,
  parseResult: ParseResult
): RepositoryGraph {
  const startTime = performance.now();

  logger.info("Building dependency graph...");

  const nodes: GraphNode[] =
    parseResult.files.map((file) => ({
      id: file.id,
      name: file.name,
      path: file.relativePath,
      folder: path.posix.dirname(file.relativePath),
      extension: file.extension,
      language: file.language,
      size: file.size,
      lines: file.lines,

      exports: file.exports,
      dependencies: file.dependencies,

      inDegree: 0,
      outDegree: 0,

      isCircular: false,
      isIsolated: false,

      parseError: file.parseError,
    }));

  const nodeIds = new Set(
    nodes.map((node) => node.id)
  );

  const edgeMap = new Map<string, GraphEdge>();

  for (const file of parseResult.files) {
    for (const dependency of file.dependencies) {
      if (
        dependency.status !== "internal" ||
        !dependency.resolvedPath ||
        !nodeIds.has(dependency.resolvedPath)
      ) {
        continue;
      }

      const source = file.id;
      const target = dependency.resolvedPath;

      const id = JSON.stringify([source, target]);

      const existing = edgeMap.get(id);

      if (existing) {
        existing.count++;

        if (!existing.kinds.includes(dependency.kind)) {
          existing.kinds.push(dependency.kind);
        }

        if (!existing.imports.includes(dependency.source)) {
          existing.imports.push(dependency.source);
        }

        continue;
      }

      edgeMap.set(id, {
        id,
        source,
        target,
        kinds: [dependency.kind],
        imports: [dependency.source],
        count: 1,
        isCircular: false,
      });
    }
  }

  const edges = Array.from(edgeMap.values());

  const {
    adjacency,
    reverseAdjacency,
  } = buildAdjacencyLists(
    Array.from(nodeIds),
    edges
  );

  const cycles =
    detectCircularDependencies(adjacency);

  const cycleMembership =
    new Map<string, string>();

  for (const cycle of cycles) {
    for (const fileId of cycle.files) {
      cycleMembership.set(fileId, cycle.id);
    }
  }

  let isolatedFiles = 0;

  for (const node of nodes) {
    node.inDegree =
      reverseAdjacency[node.id].length;

    node.outDegree =
      adjacency[node.id].length;

    node.isCircular =
      cycleMembership.has(node.id);

    node.isIsolated =
      node.inDegree === 0 &&
      node.outDegree === 0;

    if (node.isIsolated) {
      isolatedFiles++;
    }
  }

  for (const edge of edges) {
    const sourceCycle =
      cycleMembership.get(edge.source);

    const targetCycle =
      cycleMembership.get(edge.target);

    edge.isCircular =
      sourceCycle !== undefined &&
      sourceCycle === targetCycle;
  }

  const totalFiles = nodes.length;
  const totalEdges = edges.length;

  const nonSelfEdges = edges.filter(
    (edge) => edge.source !== edge.target
  ).length;

  const density =
    totalFiles > 1
      ? nonSelfEdges /
        (totalFiles * (totalFiles - 1))
      : 0;

  return {
    rootDir: scanResult.rootDir,

    repositoryName: path.basename(
      scanResult.rootDir
    ),

    nodes,
    edges,

    adjacency,
    reverseAdjacency,

    cycles,

    stats: {
      totalFiles,
      totalEdges,

      totalLines: scanResult.totalLines,
      totalSize: scanResult.totalSize,

      circularGroups: cycles.length,
      circularFiles: cycleMembership.size,
      isolatedFiles,

      externalDependencies:
        parseResult.externalDependencies,

      unresolvedDependencies:
        parseResult.unresolvedDependencies,

      failedFiles: parseResult.failedFiles,

      density,

      duration: Math.round(
        performance.now() - startTime
      ),
    },
  };
}
