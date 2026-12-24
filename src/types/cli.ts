
export interface CLIOptions {
  port: number;
  open: boolean;
  ignore: string[];
  verbose: boolean;
  impact?: string;
  json?: boolean;
}

export interface ScanConfig extends CLIOptions {
  rootDir: string;
}
