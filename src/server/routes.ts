
import { Router } from "express";

import type {
  RepositoryGraph,
} from "../types/graph.js";

import { analyzeImpact } from "../graph/impact.js";

import {
  sendSuccess,
  sendError,
} from "./response.js";

export function createApiRouter(
  graph: RepositoryGraph
): Router {
  const router = Router();

  // O(1) average file lookup
  const nodeMap = new Map(
    graph.nodes.map((node) => [
      node.id,
      node,
    ])
  );

  router.get("/health", (_req, res) => {
    sendSuccess(res, {
      status: "running",
      service: "repo-xray",
      repository: graph.repositoryName,
      uptime: process.uptime(),
    });
  });

  router.get("/graph", (_req, res) => {
    sendSuccess(res, graph);
  });

  router.get("/stats", (_req, res) => {
    sendSuccess(res, graph.stats);
  });

  router.get("/nodes", (_req, res) => {
    sendSuccess(res, graph.nodes);
  });

  router.get("/edges", (_req, res) => {
    sendSuccess(res, graph.edges);
  });

  router.get("/cycles", (_req, res) => {
    sendSuccess(res, graph.cycles);
  });

  router.get("/file", (req, res) => {
    const id = req.query.id;

    if (typeof id !== "string" || !id) {
      sendError(res, "File ID is required");
      return;
    }

    const node = nodeMap.get(id);

    if (!node) {
      sendError(res, "File not found", 404);
      return;
    }

    const dependencies = (
      graph.adjacency[id] ?? []
    ).map((target) => nodeMap.get(target));

    const dependents = (
      graph.reverseAdjacency[id] ?? []
    ).map((source) => nodeMap.get(source));

    sendSuccess(res, {
      ...node,
      internalDependencies: dependencies,
      dependents,
    });
  });

  router.get("/impact", (req, res) => {
    const id = req.query.id;

    if (typeof id !== "string" || !id) {
      sendError(res, "File ID is required");
      return;
    }

    if (!nodeMap.has(id)) {
      sendError(res, "File not found", 404);
      return;
    }

    const impact = analyzeImpact(
      id,
      graph.reverseAdjacency
    );

    sendSuccess(res, impact);
  });

  router.get("/search", (req, res) => {
    const query = req.query.q;

    if (
      typeof query !== "string" ||
      !query.trim()
    ) {
      sendSuccess(res, []);
      return;
    }

    const searchTerm = query
      .trim()
      .toLowerCase();

    const matches = graph.nodes
      .filter((node) =>
        node.path
          .toLowerCase()
          .includes(searchTerm)
      )
      .slice(0, 100);

    sendSuccess(res, matches);
  });

  router.use((_req, res) => {
    sendError(res, "API endpoint not found", 404);
  });

  return router;
}
