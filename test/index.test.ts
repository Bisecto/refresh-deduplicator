import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createRefreshDeduplicator } from '../src/index.ts';

describe('createRefreshDeduplicator', () => {
  it('deduplicates concurrent calls with the same key', async () => {
    let calls = 0;
    const deduped = createRefreshDeduplicator(async (token: string) => {
      calls += 1;
      await new Promise((r) => setTimeout(r, 20));
      return `refreshed-${token}-${calls}`;
    }, 100);

    const [a, b, c] = await Promise.all([
      deduped('user-1', 'abc'),
      deduped('user-1', 'abc'),
      deduped('user-1', 'abc'),
    ]);

    assert.equal(calls, 1);
    assert.equal(a, 'refreshed-abc-1');
    assert.equal(b, 'refreshed-abc-1');
    assert.equal(c, 'refreshed-abc-1');
  });

  it('runs separate operations for different keys', async () => {
    let calls = 0;
    const deduped = createRefreshDeduplicator(async (id: string) => {
      calls += 1;
      return `${id}-${calls}`;
    }, 100);

    const [a, b] = await Promise.all([deduped('k1', 'a'), deduped('k2', 'b')]);
    assert.equal(calls, 2);
    assert.notEqual(a, b);
  });

  it('re-runs after TTL expires', async () => {
    let calls = 0;
    const deduped = createRefreshDeduplicator(async () => {
      calls += 1;
      return calls;
    }, 20);

    const first = await deduped('k1');
    assert.equal(first, 1);

    await new Promise((r) => setTimeout(r, 35));
    const second = await deduped('k1');
    assert.equal(second, 2);
  });
});
