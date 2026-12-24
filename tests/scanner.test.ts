
import { describe, it, expect } from "vitest";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";

import { scanRepository } from "../src/scanner/scanner.js";

describe("Repository Scanner", () => {
  it("discovers supported files and ignores unwanted files", async () => {
    const rootDir = await fs.mkdtemp(
      path.join(os.tmpdir(), "repo-xray-")
    );

    try {
      await fs.mkdir(path.join(rootDir, "src"));

      await fs.mkdir(
        path.join(rootDir, "node_modules")
      );

      await fs.writeFile(
        path.join(rootDir, "src", "index.ts"),
        "console.log('Hello');"
      );

      await fs.writeFile(
        path.join(rootDir, "src", "app.js"),
        "console.log('App');"
      );

      await fs.writeFile(
        path.join(rootDir, "node_modules", "test.js"),
        "console.log('Ignored');"
      );

      await fs.writeFile(
        path.join(rootDir, "README.md"),
        "# Test"
      );

      await fs.writeFile(
        path.join(rootDir, "secret.ts"),
        "export const secret = 'test';"
      );

      await fs.writeFile(
        path.join(rootDir, ".gitignore"),
        "secret.ts\n"
      );

      const result = await scanRepository({
        rootDir,
        port: 3000,
        open: false,
        ignore: [],
        verbose: false,
      });

      expect(result.totalFiles).toBe(2);

      expect(result.totalLines).toBe(2);

      expect(
        result.files.map((file) => file.relativePath)
      ).toEqual([
        "src/app.js",
        "src/index.ts",
      ]);

      expect(result.totalSize).toBeGreaterThan(0);
    } finally {
      await fs.rm(rootDir, {
        recursive: true,
        force: true,
      });
    }
  });
});
