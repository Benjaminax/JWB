import type { Store, Options, IncrementResponse } from 'express-rate-limit';
import { cacheService } from './cache.js';
import { logger } from './logger.js';

/**
 * Distributed Redis Rate Limit Store implementing express-rate-limit's Store interface.
 * 
 * In single-node development mode or when Redis is unavailable, it automatically
 * degrades gracefully to in-memory tracking. In distributed multi-container production
 * deployments, key increment operations and window TTL calculations run atomically
 * via Redis to ensure rate limits are synchronized across all application instances.
 */
export class RedisRateLimitStore implements Store {
  windowMs: number = 15 * 60 * 1000;
  prefix: string = 'rl:';
  private localFallback: Map<string, { totalHits: number; resetTime: Date }> = new Map();

  constructor(prefix: string = 'rl:') {
    this.prefix = prefix;
  }

  init(options: Options): void {
    if (options && options.windowMs) {
      this.windowMs = options.windowMs;
    }
  }

  async increment(key: string): Promise<IncrementResponse> {
    const redisKey = `${this.prefix}${key}`;

    try {
      if (cacheService.isClientConnected()) {
        const client = cacheService.getClient();
        if (client) {
          const multi = client.multi();
          multi.incr(redisKey);
          multi.pTTL(redisKey);
          const results = await multi.exec();

          let hits = Number(results[0]);
          let pttl = Number(results[1]);

          // If newly created key (pttl < 0), set window TTL in ms
          if (pttl < 0) {
            await client.pExpire(redisKey, this.windowMs);
            pttl = this.windowMs;
          }

          const resetTime = new Date(Date.now() + (pttl > 0 ? pttl : this.windowMs));
          return { totalHits: hits, resetTime };
        }
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : String(err);
      logger.warn(`[RedisRateLimitStore] Redis error for key ${key}: ${msg}. Falling back to in-memory store.`);
    }

    // Fallback: In-memory store when Redis is unconfigured or offline
    const now = Date.now();
    const entry = this.localFallback.get(key);
    if (!entry || entry.resetTime.getTime() <= now) {
      const resetTime = new Date(now + this.windowMs);
      this.localFallback.set(key, { totalHits: 1, resetTime });
      return { totalHits: 1, resetTime };
    }

    entry.totalHits += 1;
    return { totalHits: entry.totalHits, resetTime: entry.resetTime };
  }

  async decrement(key: string): Promise<void> {
    const redisKey = `${this.prefix}${key}`;
    try {
      if (cacheService.isClientConnected()) {
        const client = cacheService.getClient();
        if (client) {
          await client.decr(redisKey);
          return;
        }
      }
    } catch {
      // Ignore fallback error
    }

    const entry = this.localFallback.get(key);
    if (entry && entry.totalHits > 0) {
      entry.totalHits -= 1;
    }
  }

  async resetKey(key: string): Promise<void> {
    const redisKey = `${this.prefix}${key}`;
    try {
      if (cacheService.isClientConnected()) {
        const client = cacheService.getClient();
        if (client) {
          await client.del(redisKey);
        }
      }
    } catch {
      // Ignore
    }
    this.localFallback.delete(key);
  }

  async resetAll(): Promise<void> {
    this.localFallback.clear();
  }
}

/**
 * Factory helper for creating Redis-backed rate limiter stores.
 */
export function createRedisRateLimitStore(prefix: string = 'rl:'): Store {
  return new RedisRateLimitStore(prefix);
}
