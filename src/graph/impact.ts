
import type { ImpactResult } from "../types/graph.js";

export function analyzeImpact(
  fileId: string,
  reverseAdjacency: Record<string, string[]>
): ImpactResult {
  if (!Object.hasOwn(reverseAdjacency, fileId)) {
    throw new Error(`Unknown file: ${fileId}`);
  }

  const visited = new Set<string>([fileId]);

  const queue: string[] = [fileId];

  const distances: Record<string, number> =
    Object.create(null);

  distances[fileId] = 0;

  const directDependents: string[] = [];
  const indirectDependents: string[] = [];

  let maxDepth = 0;
  let front = 0;

  while (front < queue.length) {
    const current = queue[front++];

    for (
      const dependent of
      reverseAdjacency[current] ?? []
    ) {
      if (visited.has(dependent)) {
        continue;
      }

      visited.add(dependent);

      const distance = distances[current] + 1;

      distances[dependent] = distance;

      maxDepth = Math.max(maxDepth, distance);

      queue.push(dependent);

      if (distance === 1) {
        directDependents.push(dependent);
      } else {
        indirectDependents.push(dependent);
      }
    }
  }

  const affectedFiles = [
    ...directDependents,
    ...indirectDependents,
  ];

  return {
    fileId,
    directDependents,
    indirectDependents,
    affectedFiles,
    totalAffected: affectedFiles.length,
    maxDepth,
    distances,
  };
}

