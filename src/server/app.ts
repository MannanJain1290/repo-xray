
import express from "express";
import path from "node:path";
import fs from "node:fs";
import { fileURLToPath } from "node:url";

import { createApiRouter } from "./routes.js";
import { sendError } from "./response.js";

import { GraphStore } from "./store.js";
import { handleEvents } from "./events.js";

import type {
  RepositoryGraph,
} from "../types/graph.js";

import type {
  ErrorRequestHandler,
} from "express";

import {
  securityHeaders,
  validateLocalRequest,
} from "./security.js";

export function createApp(
  input: RepositoryGraph | GraphStore
) {
  const app = express();
  app.set("trust proxy", false);

  app.disable("x-powered-by");

  app.use(validateLocalRequest);
  app.use(securityHeaders);
  const store = input instanceof GraphStore ? input : new GraphStore(input);

  app.disable("x-powered-by");

  app.use((_req, res, next) => {
    res.setHeader(
      "X-Content-Type-Options",
      "nosniff"
    );

    res.setHeader(
      "Cache-Control",
      "no-store"
    );

    next();
  });

  app.get("/api/events", (req, res) => {
    handleEvents(req, res, store);
  });

  let routerVersion = store.getVersion();

  let apiRouter = createApiRouter(
    store.getGraph()
  );

  app.use("/api", (req, res, next) => {
    if (routerVersion !== store.getVersion()) {
      apiRouter = createApiRouter(
        store.getGraph()
      );

      routerVersion = store.getVersion();
    }

    apiRouter(req, res, next);
  });

  const currentDir = path.dirname(
    fileURLToPath(import.meta.url)
  );

  const dashboardPath = path.resolve(
    currentDir,
    "../../dashboard/dist"
  );

  const indexPath = path.join(
    dashboardPath,
    "index.html"
  );

  if (fs.existsSync(indexPath)) {
    app.use(express.static(dashboardPath));

    app.get("/", (_req, res) => {
      res.sendFile(indexPath);
    });
  } else {
    app.get("/", (_req, res) => {
      res.type("html").send(`
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport"
                content="width=device-width, initial-scale=1">
          <title>Repo X-Ray</title>
          <style>
            body {
              background: #0b1120;
              color: #e2e8f0;
              font-family: system-ui, sans-serif;
              padding: 48px;
            }
            main {
              max-width: 720px;
              margin: auto;
            }
            a {
              color: #38bdf8;
              display: block;
              margin: 12px 0;
            }
            .status {
              color: #4ade80;
            }
          </style>
        </head>
        <body>
          <main>
            <h1>Repo X-Ray</h1>
            <p class="status">
              Backend running successfully.
            </p>
            <p>
              The interactive dashboard will be
              available after Phase 7.
            </p>
            <h2>Available API endpoints</h2>
            <a href="/api/health">Server health</a>
            <a href="/api/graph">Repository graph</a>
            <a href="/api/stats">Statistics</a>
            <a href="/api/nodes">Source files</a>
            <a href="/api/edges">Dependencies</a>
            <a href="/api/cycles">Circular dependencies</a>
          </main>
        </body>
        </html>
      `);
    });
  }

  app.use((_req, res) => {
    sendError(res, "Route not found", 404);
  });

  const errorHandler: ErrorRequestHandler = (
    error,
    _req,
    res,
    next
  ) => {
    console.error(error);

    if (res.headersSent) {
      next(error);
      return;
    }

    sendError(
      res,
      "Internal server error",
      500
    );
  };

  app.use(errorHandler);

  return app;
}
