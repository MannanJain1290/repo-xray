
import type {
  Request,
  Response,
} from "express";

import type { GraphStore } from "./store.js";

import { LIMITS } from "../config/limits.js";

const clients = new WeakMap<GraphStore, number>();

export function handleEvents(
  _req: Request,
  res: Response,
  store: GraphStore
): void {
  const activeClients = clients.get(store) ?? 0;

  if (activeClients >= LIMITS.MAX_SSE_CLIENTS) {
    res.status(503).json({
      success: false,
      error: "Too many live connections",
    });

    return;
  }

  clients.set(store, activeClients + 1);

  store.setMaxListeners(
    LIMITS.MAX_SSE_CLIENTS + 5
  );

  res.setHeader(
    "Content-Type",
    "text/event-stream"
  );

  res.setHeader(
    "Cache-Control",
    "no-cache, no-transform"
  );

  res.setHeader("Connection", "keep-alive");

  res.flushHeaders();

  function send(event: string, data: unknown) {
    if (res.destroyed || res.writableEnded) return;

    res.write(
      `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    );
  }

  const onUpdate = (data: unknown) => {
    send("graph-update", data);
  };

  store.on("update", onUpdate);

  const heartbeat = setInterval(() => {
    if (!res.destroyed && !res.writableEnded) {
      res.write(": heartbeat\n\n");
    }
  }, 15000);

  res.once("close", () => {
    clearInterval(heartbeat);

    store.removeListener("update", onUpdate);

    clients.set(
      store,
      Math.max(0, (clients.get(store) ?? 1) - 1)
    );
  });

  send("connected", {
    version: store.getVersion(),
  });
}
