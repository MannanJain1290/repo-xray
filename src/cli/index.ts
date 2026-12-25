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
import { buildGraph } from "../graph/builder.js";
import { printGraphSummary } from "../graph/summary.js";
import { analyzeImpact } from "../graph/impact.js";
import { startServer } from "../server/index.js";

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
  .option("--impact <file>","Analyze the impact of modifying a file")
  .option("--json","Output repository graph as JSON",false)
  .option("--cli-only","Analyze repository without starting dashboard",false)
  .option("--watch","Monitor repository changes live",false)
  .action(async (directory: string, options: CLIOptions) => {
    try {
      const rootDir = validatePath(directory);

      const config: ScanConfig = {
        rootDir,
        port: options.port,
        open: options.open,
        ignore: options.ignore,
        verbose: options.verbose,
        impact: options.impact,
        json: options.json,
        cliOnly: options.cliOnly,
        watch: options.watch ?? false,
      };

      if (!config.json) {
        console.log(`
  ================================
            REPO X-RAY
  ================================
        `);
      }

      logger.info(`Repository: ${config.rootDir}`);

      const result = await scanRepository(config);

      if (!config.json) {
        printScanSummary(result);
      }

      const parsedResult = await parseRepository(
        result,
        config.verbose
      );

      if (!config.json) {
        printParseSummary(
          parsedResult,
          config.verbose
        );
      }

      const graph = buildGraph(
        result,
        parsedResult
      );

      if (config.impact) {
        const fileId = config.impact
          .replace(/\\/g, "/")
          .replace(/^\.\//, "");

        const impact = analyzeImpact(
          fileId,
          graph.reverseAdjacency
        );

        if (config.json) {
          console.log(
            JSON.stringify(impact, null, 2)
          );

          return;
        }

        printGraphSummary(graph);

        console.log("\nChange Impact Analysis");

        console.table({
          "Modified file": impact.fileId,
          "Direct dependents":
            impact.directDependents.length,
          "Indirect dependents":
            impact.indirectDependents.length,
          "Total affected":
            impact.totalAffected,
          "Maximum depth":
            impact.maxDepth,
        });

        console.log("\nAffected Files:");

        console.table(
          impact.affectedFiles.map((file) => ({
            File: file,
            Distance: impact.distances[file],
          }))
        );

        return;
      }

      if (config.json) {
        console.log(
          JSON.stringify(graph, null, 2)
        );

        return;
      }

      printGraphSummary(graph);

      logger.success(
        "Repository analysis completed."
      );

      if (!config.cliOnly) {

        await startServer(graph, {
          port: config.port,
          open: config.open,
          verbose: config.verbose,

          watch: config.watch ?? false,
          rootDir: config.rootDir,

          rebuild: async () => {
            const scanned =
              await scanRepository(config);

            const parsed =
              await parseRepository(scanned);

            return buildGraph(scanned, parsed);
          },
        });

      }
    } catch (error) {
      logger.error(
        error instanceof Error
          ? error.message
          : String(error)
      );

      process.exitCode = 1;
    }
  });


await program.parseAsync(process.argv);
