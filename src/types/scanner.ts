
export type SupportedLanguage =
  | "javascript"
  | "typescript";

export interface SourceFile {
  id: string;
  name: string;
  absolutePath: string;
  relativePath: string;
  extension: string;
  language: SupportedLanguage;
  size: number;
  lines: number;
}

export interface ScanResult {
  rootDir: string;
  files: SourceFile[];
  totalFiles: number;
  totalLines: number;
  totalSize: number;
  duration: number;
}
