
import fs from "node:fs/promises";

import { extractDependencies } from "./extractor.js";
import { DependencyResolver } from "./resolver.js";
import { logger } from "../utils/logger.js";

import type { ScanResult } from "../types/scanner.js";
import type {
  ParsedFile,
  ParseResult,
} from "../types/parser.js";

export async function parseRepository(
  scanResult: ScanResult,
  verbose = false
): Promise<ParseResult> {
  const startTime = performance.now();

  logger.info("Analyzing source code...");

  const resolver = new DependencyResolver(
    scanResult.rootDir,
    scanResult.files
  );

  const files: ParsedFile[] = [];

  let totalDependencies = 0;
  let internalDependencies = 0;
  let externalDependencies = 0;
  let unresolvedDependencies = 0;
  let failedFiles = 0;

  for (const file of scanResult.files) {
    try {
      const content = await fs.readFile(
        file.absolutePath,
        "utf-8"
      );

      const extracted = extractDependencies(
        content,
        file.extension
      );

      const dependencies =
        extracted.dependencies.map(
          (dependency) =>
            resolver.resolve(dependency, file)
        );

      for (const dependency of dependencies) {
        totalDependencies++;

        switch (dependency.status) {
          case "internal":
            internalDependencies++;
            break;

          case "external":
            externalDependencies++;
            break;

          case "unresolved":
            unresolvedDependencies++;
            break;
        }
      }

      files.push({
        ...file,
        dependencies,
        exports: extracted.exports,
        parseError: null,
      });

      logger.debug(
        `Parsed: ${file.relativePath} (${dependencies.length} dependencies)`,
        verbose
      );
    } catch (error) {
      failedFiles++;

      const message =
        error instanceof Error
          ? error.message
          : String(error);

      files.push({
        ...file,
        dependencies: [],
        exports: [],
        parseError: message,
      });

      logger.warn(
        `Unable to parse: ${file.relativePath}`
      );

      logger.debug(message, verbose);
    }
  }

  return {
    files,
    totalDependencies,
    internalDependencies,
    externalDependencies,
    unresolvedDependencies,
    failedFiles,
    duration: Math.round(
      performance.now() - startTime
    ),
  };
}
