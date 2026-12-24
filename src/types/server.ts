
export interface ServerOptions {
  port: number;
  open: boolean;
  verbose: boolean;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}
