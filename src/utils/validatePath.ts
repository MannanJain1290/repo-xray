
import fs from "node:fs";
import path from "node:path";

export function validatePath(directory: string): string {
  const absolutePath = path.resolve(directory);

  if (!fs.existsSync(absolutePath)) {
    throw new Error(`Directory does not exist: ${absolutePath}`);
  }

  if (!fs.statSync(absolutePath).isDirectory()) {
    throw new Error(`Path is not a directory: ${absolutePath}`);
  }

  return absolutePath;
}
