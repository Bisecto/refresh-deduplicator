# refresh-deduplicator

Lightweight, zero-dependency TypeScript utility to deduplicate concurrent async refresh operations (like OAuth/JWT token refreshes) by key with a configurable result TTL.

## Why?

When multiple API requests fail with `401 Unauthorized` at the same time, each one often triggers its own token refresh call. `createRefreshDeduplicator` ensures that concurrent calls for the same key share a single in-flight promise, and optionally caches the result for a short TTL so back-to-back calls don't re-trigger the refresh.

## Usage

```ts
import { createRefreshDeduplicator } from 'refresh-deduplicator';

const refreshSession = createRefreshDeduplicator(
  async (refreshToken: string) => {
    const res = await fetch('/api/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refreshToken }),
    });
    return res.json();
  },
  5_000, // cache result for 5 seconds (default)
);

// Concurrent calls with the same key share one network request:
const [s1, s2] = await Promise.all([
  refreshSession('user-123', token),
  refreshSession('user-123', token),
]);
```

## API

### `createRefreshDeduplicator(operation, resultTtlMs = 5_000)`

- `operation`: `(...args: A) => Promise<T>` — The async function to deduplicate.
- `resultTtlMs`: `number` — How long (in ms) to keep the settled promise in the cache before allowing a fresh call. Defaults to `5000`.
- Returns: `(key: string, ...args: A) => Promise<T>`

## License

MIT
