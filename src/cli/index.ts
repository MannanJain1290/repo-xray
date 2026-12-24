#!/usr/bin/env node

import { Command, InvalidArgumentError } from "commander";
import { readFileSync } from "node:fs";
import { validatePath } from "../utils/validatePath.js";
import { logger } from "../utils/logger.js";
import type { CLIOptions, ScanConfig } from "../types/cli.js";
import { scanRepository } from "../scanner/scanner.js";
import { printScanSummary } from "../scanner/summary.js";
import { parseRepository } from "../parser/parser.js";
import { printParseSummary } from "../parser/summary.js";

const packageJson = JSON.parse(
  readFileSync(
    new URL("../../package.json", import.meta.url),
    "utf-8"
  )
);

const program = new Command();

function parsePort(value: string): number {
  const port = Number(value);

  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new InvalidArgumentError(
      "Port must be an integer between 1 and 65535."
    );
  }

  return port;
}

program
  .name("repo-xray")
  .description("Visualize and understand your codebase")
  .version(packageJson.version)
  .argument("[directory]", "Repository directory", ".")
  .option("-p, --port <number>", "Dashboard port", parsePort, 3000)
  .option("--no-open", "Do not open browser automatically")
  .option("-i, --ignore <patterns...>", "Ignore file patterns", [])
  .option("-v, --verbose", "Enable verbose logging", false)
  .action(async (directory: string, options: CLIOptions) => {
    try {
      const rootDir = validatePath(directory);

      const config: ScanConfig = {
        rootDir,
        port: options.port,
        open: options.open,
        ignore: options.ignore,
        verbose: options.verbose,
      };

      console.log(`
================================
          REPO X-RAY
================================
      `);

      logger.info(`Repository: ${config.rootDir}`);
      logger.info(`Port: ${config.port}`);
      logger.info(`Auto open: ${config.open}`);

      logger.debug(
        `Configuration: ${JSON.stringify(config, null, 2)}`,
        config.verbose
      );

      const result = await scanRepository(config);

      printScanSummary(result);

      logger.success("Repository scanned successfully.");

      const parsedResult = await parseRepository(
        result,
        config.verbose
      );

      printParseSummary(
        parsedResult,
        config.verbose
      );

      logger.success("Dependency analysis completed.");
    } catch (error) {
      logger.error(
        error instanceof Error ? error.message : String(error)
      );

      process.exitCode = 1;
    }
  });

await program.parseAsync(process.argv);
