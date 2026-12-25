import type { RepositoryGraph, } from "./graph.js";

export interface ServerOptions {
  port: number;
  open: boolean;
  verbose: boolean;
  watch?: boolean;
  rootDir?: string;
  rebuild?: () => Promise<RepositoryGraph>;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
