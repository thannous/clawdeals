import type { getRedis } from "./upstash";

// Compiled by tsc only. A successful write without expiration survives a crashed worker.
export function checkTransientWrites(redis: ReturnType<typeof getRedis>) {
  redis.set("cache", { id: 1 }, { ex: 60 });
  redis.set("lock", "owner", { nx: true, px: 500 });
  redis.set("session", "token", { exat: 2_000_000_000 });
  // @ts-expect-error A write followed by EXPIRE leaves an unbounded interval.
  redis.set("cache", { id: 1 });
  // @ts-expect-error NX does not limit the lifetime of a lock.
  redis.set("lock", "owner", { nx: true });
  // @ts-expect-error There might be no prior expiration to keep.
  redis.set("session", "token", { keepTtl: true });
  // @ts-expect-error Redis accepts just one expiration mode.
  redis.set("cache", "value", { ex: 60, px: 500 });
}
