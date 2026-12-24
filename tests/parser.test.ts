
import { describe, it, expect } from "vitest";

import {
  extractDependencies,
} from "../src/parser/extractor.js";

describe("AST Extractor", () => {
  it("extracts static imports", () => {
    const result = extractDependencies(
      `
      import express from "express";
      import User from "./User";
      `,
      ".js"
    );

    expect(
      result.dependencies.map((d) => d.source)
    ).toEqual(["express", "./User"]);
  });

  it("extracts CommonJS dependencies", () => {
    const result = extractDependencies(
      `const fs = require("node:fs");`,
      ".js"
    );

    expect(result.dependencies[0].kind)
      .toBe("require");
  });

  it("extracts dynamic imports", () => {
    const result = extractDependencies(
      `const module = import("./module");`,
      ".js"
    );

    expect(result.dependencies[0].kind)
      .toBe("dynamic-import");
  });

  it("extracts TypeScript type imports", () => {
    const result = extractDependencies(
      `import type { User } from "./types";`,
      ".ts"
    );

    expect(result.dependencies[0].kind)
      .toBe("type-import");
  });

  it("extracts named and default exports", () => {
    const result = extractDependencies(
      `
      export const count = 10;
      export function hello() {}
      export default hello;
      `,
      ".js"
    );

    expect(result.exports).toEqual([
      "count",
      "hello",
      "default",
    ]);
  });

  it("extracts re-exports", () => {
    const result = extractDependencies(
      `export * from "./utils";`,
      ".js"
    );

    expect(result.dependencies[0].kind)
      .toBe("re-export");
  });

  it("ignores imports inside comments", () => {
    const result = extractDependencies(
      `
      // import fake from "./fake";
      import real from "./real";
      `,
      ".js"
    );

    expect(result.dependencies).toHaveLength(1);

    expect(result.dependencies[0].source)
      .toBe("./real");
  });

  it("throws for invalid syntax", () => {
    expect(() =>
      extractDependencies("const = ;", ".js")
    ).toThrow();
  });
});

