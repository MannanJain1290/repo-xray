
import path from "node:path";
import ts from "typescript";

import { SOURCE_EXTENSIONS } from "../scanner/constants.js";

import type { SourceFile } from "../types/scanner.js";
import type { Dependency } from "../types/parser.js";
import type { RawDependency } from "./extractor.js";

function normalize(filePath: string): string {
  const normalized = path.resolve(filePath);

  return process.platform === "win32"
    ? normalized.toLowerCase()
    : normalized;
}

export class DependencyResolver {
  private fileIndex = new Map<string, string>();

  private compilerOptions: ts.CompilerOptions;

  private resolutionCache: ts.ModuleResolutionCache;

  constructor(
    private rootDir: string,
    files: SourceFile[]
  ) {
    for (const file of files) {
      this.fileIndex.set(
        normalize(file.absolutePath),
        file.id
      );
    }

    this.compilerOptions = this.loadCompilerOptions();

    this.resolutionCache =
      ts.createModuleResolutionCache(
        rootDir,
        normalize,
        this.compilerOptions
      );
  }

  private loadCompilerOptions(): ts.CompilerOptions {
    const defaults: ts.CompilerOptions = {
      allowJs: true,
      moduleResolution:
        ts.ModuleResolutionKind.Bundler,
      module: ts.ModuleKind.ESNext,
      jsx: ts.JsxEmit.Preserve,
    };

    const configPath = ts.findConfigFile(
      this.rootDir,
      ts.sys.fileExists,
      "tsconfig.json"
    );

    if (!configPath) return defaults;

    const config = ts.readConfigFile(
      configPath,
      ts.sys.readFile
    );

    if (config.error) return defaults;

    const parsed = ts.parseJsonConfigFileContent(
      config.config,
      ts.sys,
      path.dirname(configPath)
    );

    return {
      ...defaults,
      ...parsed.options,
    };
  }

  private findLocalFile(
    targetPath: string
  ): string | null {
    const candidates = [targetPath];

    const extension = path.extname(targetPath);

    const replacements: Record<string, string[]> = {
      ".js": [".ts", ".tsx", ".jsx"],
      ".jsx": [".tsx"],
      ".mjs": [".mts"],
      ".cjs": [".cts"],
    };

    for (const replacement of
      replacements[extension] ?? []) {
      candidates.push(
        targetPath.slice(0, -extension.length) +
          replacement
      );
    }

    for (const ext of SOURCE_EXTENSIONS) {
      candidates.push(targetPath + ext);

      candidates.push(
        path.join(targetPath, `index${ext}`)
      );
    }

    for (const candidate of candidates) {
      const id = this.fileIndex.get(
        normalize(candidate)
      );

      if (id !== undefined) {
        return id;
      }
    }

    return null;
  }

  private matchesAlias(source: string): boolean {
    const aliases = Object.keys(
      this.compilerOptions.paths ?? {}
    );

    return aliases.some((alias) => {
      const star = alias.indexOf("*");

      if (star === -1) {
        return alias === source;
      }

      return (
        source.startsWith(alias.slice(0, star)) &&
        source.endsWith(alias.slice(star + 1))
      );
    });
  }

  resolve(
    dependency: RawDependency,
    currentFile: SourceFile
  ): Dependency {
    const { source } = dependency;

    const isRelative =
      source.startsWith("./") ||
      source.startsWith("../");

    const isAbsolute = path.isAbsolute(source);

    let resolvedPath: string | null = null;

    if (isRelative || isAbsolute) {
      const targetPath = path.resolve(
        path.dirname(currentFile.absolutePath),
        source
      );

      resolvedPath = this.findLocalFile(targetPath);
    }

    if (!resolvedPath) {
      const result = ts.resolveModuleName(
        source,
        currentFile.absolutePath,
        this.compilerOptions,
        ts.sys,
        this.resolutionCache
      );

      const resolvedFile =
        result.resolvedModule?.resolvedFileName;

      if (resolvedFile) {
        resolvedPath =
          this.fileIndex.get(
            normalize(resolvedFile)
          ) ?? null;
      }
    }

    if (resolvedPath) {
      return {
        ...dependency,
        status: "internal",
        resolvedPath,
      };
    }

    if (
      isRelative ||
      isAbsolute ||
      this.matchesAlias(source)
    ) {
      return {
        ...dependency,
        status: "unresolved",
        resolvedPath: null,
      };
    }

    return {
      ...dependency,
      status: "external",
      resolvedPath: null,
    };
  }
}
