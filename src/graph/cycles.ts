
import type {
  CircularDependency,
} from "../types/graph.js";

export function detectCircularDependencies(
  adjacency: Record<string, string[]>
): CircularDependency[] {
  let currentIndex = 0;

  const index = new Map<string, number>();
  const lowLink = new Map<string, number>();

  const stack: string[] = [];
  const onStack = new Set<string>();

  const components: string[][] = [];

  function dfs(node: string): void {
    index.set(node, currentIndex);
    lowLink.set(node, currentIndex);

    currentIndex++;

    stack.push(node);
    onStack.add(node);

    for (const neighbor of adjacency[node] ?? []) {
      if (!index.has(neighbor)) {
        dfs(neighbor);

        lowLink.set(
          node,
          Math.min(
            lowLink.get(node)!,
            lowLink.get(neighbor)!
          )
        );
      } else if (onStack.has(neighbor)) {
        lowLink.set(
          node,
          Math.min(
            lowLink.get(node)!,
            index.get(neighbor)!
          )
        );
      }
    }

    if (lowLink.get(node) === index.get(node)) {
      const component: string[] = [];

      let current: string;

      do {
        current = stack.pop()!;

        onStack.delete(current);

        component.push(current);
      } while (current !== node);

      components.push(component);
    }
  }

  for (const node of Object.keys(adjacency)) {
    if (!index.has(node)) {
      dfs(node);
    }
  }

  return components
    .filter((component) => {
      if (component.length > 1) {
        return true;
      }

      const node = component[0];

      return adjacency[node]?.includes(node);
    })
    .map((component, i) => ({
      id: `cycle-${i + 1}`,
      files: component.sort(),
      size: component.length,
    }));
}

