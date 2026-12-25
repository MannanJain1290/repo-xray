
import type {
  Request,
  Response,
} from "express";

import type { GraphStore } from "./store.js";

export function handleEvents(
  _req: Request,
  res: Response,
  store: GraphStore
): void {
  res.setHeader(
    "Content-Type",
    "text/event-stream"
  );

  res.setHeader(
    "Cache-Control",
    "no-cache, no-transform"
  );

  res.setHeader(
    "Connection",
    "keep-alive"
  );

  res.flushHeaders();

  function send(
    event: string,
    data: unknown
  ) {
    res.write(
      `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`
    );
  }

  send("connected", {
    version: store.getVersion(),
  });

  const onUpdate = (data: unknown) => {
    send("graph-update", data);
  };

  store.on("update", onUpdate);

  const heartbeat = setInterval(() => {
    res.write(": heartbeat\n\n");
  }, 15000);

  res.on("close", () => {
    clearInterval(heartbeat);

    store.removeListener(
      "update",
      onUpdate
    );
  });
}
