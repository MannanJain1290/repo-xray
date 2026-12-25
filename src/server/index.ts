
import type { Server } from "node:http";

import open from "open";

import { createApp } from "./app.js";
import { logger } from "../utils/logger.js";
import { GraphStore } from "./store.js";
import { watchRepository } from "../watcher/watcher.js";

import type { RepositoryGraph } from "../types/graph.js";
import type { ServerOptions } from "../types/server.js";

function listen(
  app: ReturnType<typeof createApp>,
  port: number
): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, "127.0.0.1");

    server.once("error", reject);

    server.once("listening", () => {
      server.removeListener("error", reject);
      resolve(server);
    });
  });
}

export async function startServer(
  graph: RepositoryGraph,
  options: ServerOptions
): Promise<Server> {
  // Initialize graph store and Express application
  const store = new GraphStore(graph);
  const app = createApp(store);

  let port = options.port;
  let server: Server | undefined;

  const maxAttempts = 10;

  // Find an available port
  for (
    let attempt = 0;
    attempt < maxAttempts && port <= 65535;
    attempt++
  ) {
    try {
      server = await listen(app, port);
      break;
    } catch (error) {
      const err = error as NodeJS.ErrnoException;

      if (err.code !== "EADDRINUSE") {
        throw error;
      }

      logger.warn(
        `Port ${port} is busy. Trying another port...`
      );

      port++;
    }
  }

  if (!server) {
    throw new Error(
      "Unable to find an available port."
    );
  }

  const activeServer = server;

  // Initialize live repository monitoring
  const { rootDir, rebuild } = options;

  let shuttingDown = false;

  const watcher =
    options.watch && rootDir && rebuild
      ? watchRepository({
          rootDir,

          onChange: async () => {
            const updatedGraph = await rebuild();

            if (!shuttingDown) {
              store.update(updatedGraph);
            }
          },
        })
      : undefined;

  if (watcher) {
    logger.info(
      "Live repository monitoring enabled."
    );
  }

  // Resolve actual listening port
  const address = activeServer.address();

  const actualPort =
    address && typeof address === "object"
      ? address.port
      : port;

  const url = `http://127.0.0.1:${actualPort}`;

  // Display server information
  console.log("\n================================");
  console.log("     REPO X-RAY IS RUNNING");
  console.log("================================");
  console.log(`\nDashboard: ${url}`);
  console.log(`API:       ${url}/api/graph`);
  console.log(
    `Watch mode: ${watcher ? "Enabled" : "Disabled"}`
  );
  console.log("\nPress Ctrl+C to stop the server.\n");

  // Graceful shutdown
  const shutdown = async () => {
    if (shuttingDown) return;

    shuttingDown = true;

    logger.info("Shutting down Repo X-Ray...");

    let shutdownFailed = false;

    try {
      await watcher?.close();
    } catch (error) {
      shutdownFailed = true;
      logger.error(String(error));
    }

    activeServer.close((error) => {
      if (error) {
        logger.error(error.message);
        shutdownFailed = true;
      }

      process.exitCode = shutdownFailed ? 1 : 0;
    });

    // Close active connections, including SSE
    activeServer.closeAllConnections();
  };

  // Register shutdown signals
  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  // Remove signal listeners when server closes
  activeServer.once("close", () => {
    process.removeListener("SIGINT", shutdown);
    process.removeListener("SIGTERM", shutdown);
  });

  // Handle runtime server errors
  activeServer.on("error", (error) => {
    logger.error(error.message);
  });

  // Automatically launch browser
  if (options.open) {
    try {
      await open(url);
    } catch {
      logger.warn(
        `Unable to open browser. Visit ${url} manually.`
      );
    }
  }

  return activeServer;
}
