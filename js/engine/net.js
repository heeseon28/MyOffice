// LRU cache: a Map keeps insertion order, so re-inserting on access moves a key to the "newest" end,
// and the first key is always the least recently used one.
export class LRUCache {
  constructor(capacity) {
    this.capacity = capacity;
    this.map = new Map();
  }

  get(key) {
    if (!this.map.has(key)) return undefined;
    const value = this.map.get(key);
    this.map.delete(key);
    this.map.set(key, value);
    return value;
  }

  // Returns the evicted key, if any.
  set(key, value) {
    this.map.delete(key);
    this.map.set(key, value);
    if (this.map.size <= this.capacity) return undefined;
    const oldest = this.map.keys().next().value;
    this.map.delete(oldest);
    return oldest;
  }
}

// Exponential backoff with jitter (like TCP retransmission timeouts): wait base·2^attempt,
// randomized between 50% and 100% so many clients do not retry at the same moment.
export const backoffDelay = (attempt, base = 800, rand = Math.random) => base * 2 ** attempt * (0.5 + rand() / 2);

export async function withRetry(fn, { tries = 3, shouldRetry = () => true, base, sleep = (ms) => new Promise((r) => setTimeout(r, ms)) } = {}) {
  for (let attempt = 0; ; attempt++) {
    try {
      return await fn(attempt);
    } catch (err) {
      if (attempt + 1 >= tries || !shouldRetry(err)) throw err;
      await sleep(backoffDelay(attempt, base));
    }
  }
}
