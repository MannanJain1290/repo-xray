
import chokidar from "chokidar";

import { logger } from "../utils/logger.js";

interface WatchOptions {
  rootDir: string;
  onChange: () => Promise<void>;
  debounceMs?: number;
}

export function watchRepository({
  rootDir,
  onChange,
  debounceMs = 500,
}: WatchOptions) {
  let timer: ReturnType<typeof setTimeout>
    | undefined;

  let analyzing = false;
  let pending = false;
  let closed = false;

  async function rebuild() {
    if (closed) return;

    if (analyzing) {
      pending = true;
      return;
    }

    analyzing = true;

    try {
      logger.info(
        "Repository changed. Reanalyzing..."
      );

      await onChange();

      logger.success(
        "Repository graph updated."
      );
    } catch (error) {
      logger.error(String(error));
    } finally {
      analyzing = false;

      if (pending && !closed) {
        pending = false;
        schedule();
      }
    }
  }

  function schedule() {
    if (closed) return;

    clearTimeout(timer);

    timer = setTimeout(() => {
      void rebuild();
    }, debounceMs);
  }

  const watcher = chokidar.watch(rootDir, {
    ignoreInitial: true,

    ignored: (filePath) =>
      /(^|[\\/])(?:node_modules|\.git|dist|build|coverage)([\\/]|$)/
        .test(filePath),

    awaitWriteFinish: {
      stabilityThreshold: 300,
      pollInterval: 100,
    },
  });

  const supportedExtension =
    /\.(js|jsx|ts|tsx|mjs|cjs|mts|cts|json)$/i;

  watcher.on("all", (event, filePath) => {
    if (
      ["add", "change", "unlink"].includes(event) &&
      supportedExtension.test(filePath)
    ) {
      schedule();
    }
  });

  watcher.on("error", (error) => {
    logger.error(String(error));
  });

  return {
    async close() {
      closed = true;
      clearTimeout(timer);
      await watcher.close();
    },
  };
}
