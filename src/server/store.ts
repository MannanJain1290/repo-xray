
import { EventEmitter } from "node:events";

import type {
  RepositoryGraph,
} from "../types/graph.js";

export class GraphStore extends EventEmitter {
  private graph: RepositoryGraph;
  private version = 1;

  constructor(graph: RepositoryGraph) {
    super();
    this.graph = graph;
  }

  getGraph(): RepositoryGraph {
    return this.graph;
  }

  getVersion(): number {
    return this.version;
  }

  update(graph: RepositoryGraph): void {
    this.graph = graph;
    this.version++;

    this.emit("update", {
      version: this.version,
      timestamp: Date.now(),
    });
  }
}
