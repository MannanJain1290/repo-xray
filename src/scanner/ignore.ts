
import fs from "node:fs/promises";
import path from "node:path";
import ignore from "ignore";

export async function createIgnoreMatcher(
  rootDir: string,
  customPatterns: string[] = []
) {
  const matcher = ignore();

  const gitignorePath = path.join(
    rootDir,
    ".gitignore"
  );

  try {
    const content = await fs.readFile(
      gitignorePath,
      "utf-8"
    );

    matcher.add(content);
  } catch (error) {
    if (
      (error as NodeJS.ErrnoException).code !== "ENOENT"
    ) {
      throw error;
    }
  }

  matcher.add(customPatterns);

  return matcher;
}
