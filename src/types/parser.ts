
import type { SourceFile } from "./scanner.js";

export type DependencyKind =
  | "import"
  | "require"
  | "dynamic-import"
  | "re-export"
  | "type-import";

export type DependencyStatus =
  | "internal"
  | "external"
  | "unresolved";

export interface Dependency {
  source: string;
  kind: DependencyKind;
  status: DependencyStatus;
  resolvedPath: string | null;
  line: number;
}

export interface ParsedFile extends SourceFile {
  dependencies: Dependency[];
  exports: string[];
  parseError: string | null;
}

export interface ParseResult {
  files: ParsedFile[];
  totalDependencies: number;
  internalDependencies: number;
  externalDependencies: number;
  unresolvedDependencies: number;
  failedFiles: number;
  duration: number;
}
