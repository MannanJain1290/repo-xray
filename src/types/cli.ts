export interface CLIOptions {
  port: number;
  open: boolean;
  ignore: string[];
  verbose: boolean;
  impact?: string;
  json?: boolean;
  cliOnly?: boolean;
  watch?: boolean;
}

export interface ScanConfig extends CLIOptions {
  rootDir: string;
}