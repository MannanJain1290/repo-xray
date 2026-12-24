
import type { ScanResult } from "../types/scanner.js";
import { formatSize } from "../utils/formatSize.js";

export function printScanSummary(
  result: ScanResult
): void {
  console.log("\nRepository Scan Summary");
  console.log("--------------------------------");

  console.table({
    "Source files": result.totalFiles,
    "Total lines": result.totalLines,
    "Source size": formatSize(result.totalSize),
    "Scan duration": `${result.duration} ms`,
  });

  const languages: Record<string, number> = {};

  for (const file of result.files) {
    languages[file.language] =
      (languages[file.language] || 0) + 1;
  }

  console.log("\nLanguages:");
  console.table(languages);
}
