
import type { Server } from "node:http";

import open from "open";

import { createApp } from "./app.js";
import { logger } from "../utils/logger.js";

import type {
  RepositoryGraph,
} from "../types/graph.js";

import type {
  ServerOptions,
} from "../types/server.js";

function listen(
  app: ReturnType<typeof createApp>,
  port: number
): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(
      port,
      "127.0.0.1"
    );

    server.once("error", reject);

    server.once("listening", () => {
      server.removeListener(
        "error",
        reject
      );

      resolve(server);
    });
  });
}

export async function startServer(
  graph: RepositoryGraph,
  options: ServerOptions
): Promise<Server> {
  const app = createApp(graph);

  let port = options.port;
  let server: Server | undefined;

  const maxAttempts = 10;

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

  const url = `http://127.0.0.1:${port}`;

  console.log("\n================================");
  console.log("     REPO X-RAY IS RUNNING");
  console.log("================================");
  console.log(`\nDashboard: ${url}`);
  console.log(`API:       ${url}/api/graph`);
  console.log("\nPress Ctrl+C to stop the server.\n");

  const shutdown = () => {
    logger.info("Shutting down Repo X-Ray...");

    server.close((error) => {
      process.exitCode = error ? 1 : 0;
    });
  };

  process.once("SIGINT", shutdown);
  process.once("SIGTERM", shutdown);

  server.once("close", () => {
    process.removeListener("SIGINT", shutdown);
    process.removeListener("SIGTERM", shutdown);
  });

  server.on("error", (error) => {
    logger.error(error.message);
  });

  if (options.open) {
    try {
      await open(url);
    } catch {
      logger.warn(
        `Unable to open browser. Visit ${url} manually.`
      );
    }
  }

  return server;
}
