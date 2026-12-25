
import { Router } from "express";

import type {
  RepositoryGraph,
} from "../types/graph.js";

import { analyzeImpact } from "../graph/impact.js";

import {
  sendSuccess,
  sendError,
} from "./response.js";

import {
  findDependencyPath,
} from "../graph/pathfinder.js";

import {
  buildArchitecture,
} from "../graph/architecture.js";

import {
  analyzeHealth,
} from "../graph/health.js";

import {
  exportMermaid,
} from "../export/mermaid.js";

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

  router.get("/path", (req, res) => {
    const { from, to } = req.query;

    if (
      typeof from !== "string" ||
      typeof to !== "string"
    ) {
      sendError(
        res,
        "Source and target are required"
      );

      return;
    }

    if (
      !nodeMap.has(from) ||
      !nodeMap.has(to)
    ) {
      sendError(res, "File not found", 404);
      return;
    }

      sendSuccess(
      res,
      findDependencyPath(
        from,
        to,
        graph.adjacency
      )
    );
  });

  router.get("/architecture", (req, res) => {
    const depth = Number(
      req.query.depth ?? 2
    );

    if (
      !Number.isInteger(depth) ||
      depth < 1 ||
      depth > 10
    ) {
      sendError(res, "Invalid folder depth");
      return;
    }

    sendSuccess(
      res,
      buildArchitecture(graph, depth)
    );
  });

  router.get("/quality", (_req, res) => {
    sendSuccess(res, analyzeHealth(graph));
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

  router.get("/export/json", (_req, res) => {
    res.attachment("repo-xray.json");
    res.json(graph);
  });

  router.get("/export/mermaid", (_req, res) => {
    res.attachment("repo-xray.mmd");

    res.type("text/plain").send(
      exportMermaid(graph)
    );
  });

  return router;
}
