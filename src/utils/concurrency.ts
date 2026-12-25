
import pLimit from "p-limit";

import { LIMITS } from "../config/limits.js";

export async function processConcurrently<T, R>(
  items: T[],
  processor: (item: T) => Promise<R>,
  concurrency = LIMITS.FILE_CONCURRENCY
): Promise<R[]> {
  const limit = pLimit(concurrency);

  return Promise.all(
    items.map((item) =>
      limit(() => processor(item))
    )
  );
}
