
import type {
  CircularDependency,
} from "../types/graph.js";

interface Frame {
  node: string;
  parent: string | null;
  nextNeighbor: number;
}

export function detectCircularDependencies(
  adjacency: Record<string, string[]>
): CircularDependency[] {
  let index = 0;

  const indices = new Map<string, number>();
  const lowLinks = new Map<string, number>();

  const stack: string[] = [];
  const onStack = new Set<string>();

  const components: string[][] = [];

  function visit(node: string) {
    indices.set(node, index);
    lowLinks.set(node, index);

    index++;

    stack.push(node);
    onStack.add(node);
  }

  for (const root of Object.keys(adjacency)) {
    if (indices.has(root)) continue;

    visit(root);

    const frames: Frame[] = [
      {
        node: root,
        parent: null,
        nextNeighbor: 0,
      },
    ];

    while (frames.length > 0) {
      const frame = frames[frames.length - 1]!;

      const node = frame.node;
      const neighbors = adjacency[node] ?? [];

      if (frame.nextNeighbor < neighbors.length) {
        const neighbor =
          neighbors[frame.nextNeighbor++]!;

        if (!indices.has(neighbor)) {
          visit(neighbor);

          frames.push({
            node: neighbor,
            parent: node,
            nextNeighbor: 0,
          });
        } else if (onStack.has(neighbor)) {
          lowLinks.set(
            node,
            Math.min(
              lowLinks.get(node)!,
              indices.get(neighbor)!
            )
          );
        }

        continue;
      }

      frames.pop();

      if (frame.parent !== null) {
        lowLinks.set(
          frame.parent,
          Math.min(
            lowLinks.get(frame.parent)!,
            lowLinks.get(node)!
          )
        );
      }

      if (
        lowLinks.get(node) === indices.get(node)
      ) {
        const component: string[] = [];

        while (stack.length > 0) {
          const member = stack.pop()!;

          onStack.delete(member);
          component.push(member);

          if (member === node) break;
        }

        components.push(component);
      }
    }
  }

  return components
    .filter((component) => {
      if (component.length > 1) return true;

      const node = component[0]!;

      return (
        adjacency[node]?.includes(node) ?? false
      );
    })
    .map((files, index) => ({
      id: `cycle-${index + 1}`,
      files: files.sort(),
      size: files.length,
    }));
}
