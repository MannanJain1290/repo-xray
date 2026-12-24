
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

  const discoveredFiles = await fg(patterns, {
    cwd: rootDir,
    ignore: DEFAULT_IGNORE_PATTERNS,
    onlyFiles: true,
    dot: true,
    unique: true,
    followSymbolicLinks: false,
  });

  const filteredFiles = discoveredFiles
    .filter((file) => !matcher.ignores(file))
    .sort();

  const files: SourceFile[] = [];

  let totalLines = 0;
  let totalSize = 0;

  for (const relativePath of filteredFiles) {
    const absolutePath = path.resolve(
      rootDir,
      relativePath
    );

    try {
      const stats = await fs.stat(absolutePath);

      const content = await fs.readFile(
        absolutePath,
        "utf-8"
      );

      const extension = path.extname(relativePath);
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

      files.push(file);

      totalLines += lines;
      totalSize += stats.size;

      logger.debug(
        `Scanned: ${relativePath}`,
        verbose
      );
    } catch (error) {
      logger.warn(
        `Unable to read file: ${relativePath}`
      );

      logger.debug(String(error), verbose);
    }
  }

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
