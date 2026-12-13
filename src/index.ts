export type RefreshOperation<T, A extends unknown[]> = (...args: A) => Promise<T>;

/**
 * Creates a deduplicated async operation runner keyed by a string.
 * Concurrent calls with the same key share the in-flight promise, and
 * resolved/rejected results are cached for `resultTtlMs` milliseconds.
 */
export function createRefreshDeduplicator<T, A extends unknown[]>(
  operation: RefreshOperation<T, A>,
  resultTtlMs = 5_000,
) {
  const cache = new Map<
    string,
    { promise: Promise<T>; expiresAt: number | null }
  >();

  return (key: string, ...args: A): Promise<T> => {
    const now = Date.now();
    const cached = cache.get(key);
    if (cached && (cached.expiresAt === null || cached.expiresAt > now)) {
      return cached.promise;
    }
    for (const [cachedKey, value] of cache) {
      if (value.expiresAt !== null && value.expiresAt <= now) {
        cache.delete(cachedKey);
      }
    }

    const entry: { promise: Promise<T>; expiresAt: number | null } = {
      promise: Promise.resolve(undefined as T),
      expiresAt: null,
    };
    entry.promise = operation(...args).finally(() => {
      entry.expiresAt = Date.now() + resultTtlMs;
    });
    cache.set(key, entry);
    return entry.promise;
  };
}
