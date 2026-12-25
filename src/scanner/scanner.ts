
import fg from "fast-glob";
import fs from "node:fs/promises";
import path from "node:path";

import {
  SOURCE_EXTENSIONS,
  DEFAULT_IGNORE_PATTERNS,
} from "./constants.js";

import { createIgnoreMatcher } from "./ignore.js";

import type {
  SourceFile,
  ScanResult,
  SupportedLanguage,
} from "../types/scanner.js";

import type { ScanConfig } from "../types/cli.js";

import { logger } from "../utils/logger.js";
import { processConcurrently } from "../utils/concurrency.js";
import { LIMITS } from "../config/limits.js";

function getLanguage(
  extension: string
): SupportedLanguage {
  if (
    [".ts", ".tsx", ".mts", ".cts"].includes(extension)
  ) {
    return "typescript";
  }

  return "javascript";
}

function countLines(content: string): number {
  if (content.length === 0) {
    return 0;
  }

  const lines = content.split(/\r\n|\n|\r/);

  return lines[lines.length - 1] === ""
    ? lines.length - 1
    : lines.length;
}

export async function scanRepository(
  config: ScanConfig
): Promise<ScanResult> {
  const startTime = performance.now();

  const { rootDir, ignore, verbose } = config;

  logger.info("Scanning repository...");

  const matcher = await createIgnoreMatcher(
    rootDir,
    ignore
  );

  const patterns = SOURCE_EXTENSIONS.map(
    (extension) => `**/*${extension}`
  );

  // Discover supported source files
  const discoveredFiles = await fg(patterns, {
    cwd: rootDir,
    ignore: DEFAULT_IGNORE_PATTERNS,
    onlyFiles: true,
    dot: true,
    unique: true,
    followSymbolicLinks: false,
  });

  // Apply ignore rules and preserve ordering
  const filteredFiles = discoveredFiles
    .filter((file) => !matcher.ignores(file))
    .sort();

  // Process files using bounded concurrency
  const results = await processConcurrently(
    filteredFiles,

    async (
      relativePath
    ): Promise<SourceFile | null> => {
      const absolutePath = path.resolve(
        rootDir,
        relativePath
      );

      try {
        const stats = await fs.lstat(absolutePath);

        // Skip symbolic links and non-regular files
        if (!stats.isFile()) {
          return null;
        }

        // Skip oversized source files
        if (stats.size > LIMITS.MAX_FILE_SIZE) {
          logger.warn(
            `Skipping oversized file: ${relativePath}`
          );

          return null;
        }

        const content = await fs.readFile(
          absolutePath,
          "utf-8"
        );

        const extension = path
          .extname(relativePath)
          .toLowerCase();

        const lines = countLines(content);

        const file: SourceFile = {
          id: relativePath,
          name: path.basename(relativePath),
          absolutePath,
          relativePath,
          extension,
          language: getLanguage(extension),
          size: stats.size,
          lines,
        };

        logger.debug(
          `Scanned: ${relativePath}`,
          verbose
        );

        return file;
      } catch (error) {
        logger.warn(
          `Unable to read file: ${relativePath}`
        );

        logger.debug(String(error), verbose);

        return null;
      }
    },

    LIMITS.FILE_CONCURRENCY
  );

  // Remove skipped and unreadable files
  const files = results.filter(
    (file): file is SourceFile => file !== null
  );

  // Calculate repository statistics
  const totalLines = files.reduce(
    (sum, file) => sum + file.lines,
    0
  );

  const totalSize = files.reduce(
    (sum, file) => sum + file.size,
    0
  );

  return {
    rootDir,
    files,
    totalFiles: files.length,
    totalLines,
    totalSize,
    duration: Math.round(
      performance.now() - startTime
    ),
  };
}
