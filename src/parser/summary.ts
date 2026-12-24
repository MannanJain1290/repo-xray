
import type { ParseResult } from "../types/parser.js";

export function printParseSummary(
  result: ParseResult,
  verbose = false
): void {
  console.log("\nDependency Analysis");
  console.log("--------------------------------");

  console.table({
    "Total dependencies": result.totalDependencies,
    "Internal dependencies": result.internalDependencies,
    "External dependencies": result.externalDependencies,
    "Unresolved dependencies": result.unresolvedDependencies,
    "Failed files": result.failedFiles,
    "Parsing duration": `${result.duration} ms`,
  });

  if (!verbose) return;

  for (const file of result.files) {
    if (file.dependencies.length === 0) continue;

    console.log(`\n${file.relativePath}`);

    console.table(
      file.dependencies.map((dependency) => ({
        Import: dependency.source,
        Type: dependency.kind,
        Status: dependency.status,
        Target: dependency.resolvedPath ?? "-",
        Line: dependency.line,
      }))
    );
  }
}
