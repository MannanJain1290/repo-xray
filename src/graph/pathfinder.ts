
export interface PathResult {
  found: boolean;
  path: string[];
  distance: number;
}

export function findDependencyPath(
  source: string,
  target: string,
  adjacency: Record<string, string[]>
): PathResult {
  const queue: string[] = [source];

  const visited = new Set<string>([
    source,
  ]);

  const parent = new Map<string, string>();

  let head = 0;

  while (head < queue.length) {
    const current = queue[head++]!;

    if (current === target) {
      const path: string[] = [target];

      let node = target;

      while (node !== source) {
        node = parent.get(node)!;
        path.push(node);
      }

      path.reverse();

      return {
        found: true,
        path,
        distance: path.length - 1,
      };
    }

    for (
      const neighbor of adjacency[current] ?? []
    ) {
      if (visited.has(neighbor)) {
        continue;
      }

      visited.add(neighbor);
      parent.set(neighbor, current);
      queue.push(neighbor);
    }
  }

  return {
    found: false,
    path: [],
    distance: -1,
  };
}
