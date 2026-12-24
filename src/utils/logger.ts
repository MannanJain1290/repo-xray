
export const logger = {
  info(message: string): void {
    console.error(`\x1b[36m[INFO]\x1b[0m ${message}`);
  },

  success(message: string): void {
    console.error(`\x1b[32m[SUCCESS]\x1b[0m ${message}`);
  },

  warn(message: string): void {
    console.warn(`\x1b[33m[WARN]\x1b[0m ${message}`);
  },

  error(message: string): void {
    console.error(`\x1b[31m[ERROR]\x1b[0m ${message}`);
  },

  debug(message: string, verbose: boolean): void {
    if (verbose) {
      console.error(`\x1b[90m[DEBUG]\x1b[0m ${message}`);
    }
  },
};
