
export interface CLIOptions {
  port: number;
  open: boolean;
  ignore: string[];
  verbose: boolean;
}

export interface ScanConfig extends CLIOptions {
  rootDir: string;
}
