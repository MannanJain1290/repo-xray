
import { describe, it, expect } from "vitest";
import path from "node:path";

import { scanRepository } from "../src/scanner/scanner.js";
import { parseRepository } from "../src/parser/parser.js";

describe("Dependency Resolution", () => {
  it("resolves the sample repository", async () => {
    const rootDir = path.resolve(
      "examples/sample-project"
    );

    const scanned = await scanRepository({
      rootDir,
      port: 3000,
      open: false,
      ignore: [],
      verbose: false,
    });

    const parsed = await parseRepository(scanned);

    expect(parsed.files).toHaveLength(4);
    expect(parsed.totalDependencies).toBe(4);
    expect(parsed.internalDependencies).toBe(3);
    expect(parsed.externalDependencies).toBe(1);
    expect(parsed.unresolvedDependencies).toBe(0);
    expect(parsed.failedFiles).toBe(0);

    const indexFile = parsed.files.find(
      (file) => file.id === "index.js"
    );

    expect(
      indexFile?.dependencies[0].resolvedPath
    ).toBe("app.js");
  });
});

