import { createClient, RedisClientType } from 'redis';

const IN_MEMORY_MAX_ENTRIES = 100;

interface MemEntry {
  value: string;
  expiresAt: number; // epoch ms, 0 = no expiry
  insertedAt: number; // for LRU eviction
}

class CacheService {
  private client: RedisClientType | null = null;
  private isConnected: boolean = false;
  private connectionAttempted: boolean = false;
  private silentMode: boolean = false;

  // In-memory fallback store — used when Redis is unavailable
  private memStore: Map<string, MemEntry> = new Map();

  async connect(): Promise<void> {
    if (this.isConnected || this.connectionAttempted) return;

    this.connectionAttempted = true;

    // Check if Redis is explicitly disabled
    if (process.env.REDIS_DISABLED === 'true') {
      this.silentMode = true;
      return;
    }

    try {
      this.client = createClient({
        url: process.env.REDIS_URL || 'redis://localhost:6379',
        socket: {
          connectTimeout: 1000,
          reconnectStrategy: () => false // Disable auto-reconnect
        }
      });

      this.client.on('error', (err) => {
        // Only log error once and then go silent
        if (!this.silentMode) {
          console.warn('⚠️  Redis connection failed - running without cache');
          this.silentMode = true;
        }
      });

      this.client.on('connect', () => {
        console.log('✅ Redis connected successfully');
        this.isConnected = true;
      });

      // Set a timeout for the connection attempt
      const timeoutPromise = new Promise((_, reject) =>
        setTimeout(() => reject(new Error('Redis connection timeout')), 1500)
      );

      await Promise.race([
        this.client.connect(),
        timeoutPromise
      ]);
    } catch (error) {
      // Silent failure - app will work without Redis via in-memory fallback
      this.silentMode = true;
      this.isConnected = false;
    }
  }

  async disconnect(): Promise<void> {
    if (this.client) {
      try {
        await this.client.disconnect();
      } catch (error) {
        // Ignore disconnect errors
      }
      this.isConnected = false;
    }
  }

  // ── In-memory helpers ─────────────────────────────────────────────────────

  private memGet(key: string): string | null {
    const entry = this.memStore.get(key);
    if (!entry) return null;
    if (entry.expiresAt > 0 && Date.now() > entry.expiresAt) {
      this.memStore.delete(key);
      return null;
    }
    return entry.value;
  }

  private memSet(key: string, value: string, ttlSec?: number): void {
    // Evict oldest entry when at capacity
    if (this.memStore.size >= IN_MEMORY_MAX_ENTRIES) {
      let oldestKey: string | null = null;
      let oldestTime = Infinity;
      for (const [k, v] of this.memStore.entries()) {
        if (v.insertedAt < oldestTime) {
          oldestTime = v.insertedAt;
          oldestKey = k;
        }
      }
      if (oldestKey) this.memStore.delete(oldestKey);
    }
    this.memStore.set(key, {
      value,
      expiresAt: ttlSec ? Date.now() + ttlSec * 1000 : 0,
      insertedAt: Date.now(),
    });
  }

  private memDel(key: string): void {
    this.memStore.delete(key);
  }

  // ── Public API ────────────────────────────────────────────────────────────

  async get(key: string): Promise<string | null> {
    if (this.isConnected && this.client) {
      try {
        return await this.client.get(key);
      } catch (error) {
        // Fall through to memory store
      }
    }
    return this.memGet(key);
  }

  async set(key: string, value: string, ttl?: number): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        if (ttl) {
          await this.client.setEx(key, ttl, value);
        } else {
          await this.client.set(key, value);
        }
        return;
      } catch (error) {
        // Fall through to memory store
      }
    }
    this.memSet(key, value, ttl);
  }

  async del(key: string): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        await this.client.del(key);
      } catch (error) {
        // Silent on errors
      }
    }
    this.memDel(key);
  }

  async delPattern(pattern: string): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        const keys = await this.client.keys(pattern);
        if (keys.length > 0) {
          await this.client.del(keys);
        }
      } catch (error) {
        // Silent on errors
      }
    }
    // In-memory pattern delete (simple prefix/suffix match via regex)
    const rx = new RegExp('^' + pattern.replace(/\*/g, '.*') + '$');
    for (const k of this.memStore.keys()) {
      if (rx.test(k)) this.memStore.delete(k);
    }
  }

  async exists(key: string): Promise<boolean> {
    if (this.isConnected && this.client) {
      try {
        const result = await this.client.exists(key);
        return result === 1;
      } catch (error) {
        // Fall through to memory store
      }
    }
    return this.memGet(key) !== null;
  }

  // ── Domain-specific helpers ───────────────────────────────────────────────

  // Cache user data
  async cacheUser(userId: string, userData: any, ttl: number = 3600): Promise<void> {
    await this.set(`user:${userId}`, JSON.stringify(userData), ttl);
  }

  async getCachedUser(userId: string): Promise<any | null> {
    const data = await this.get(`user:${userId}`);
    return data ? JSON.parse(data) : null;
  }

  async invalidateUser(userId: string): Promise<void> {
    await this.del(`user:${userId}`);
  }

  // Cache newsletter subscribers count
  async cacheSubscriberCount(count: number, ttl: number = 300): Promise<void> {
    await this.set('newsletter:subscribers:count', count.toString(), ttl);
  }

  async getCachedSubscriberCount(): Promise<number | null> {
    const data = await this.get('newsletter:subscribers:count');
    return data ? parseInt(data) : null;
  }

  async invalidateSubscriberCount(): Promise<void> {
    await this.del('newsletter:subscribers:count');
  }

  // Cache full scan results (15-minute TTL by default)
  async cacheScan(key: string, result: any, ttl: number = 900): Promise<void> {
    await this.set(`scan:${key}`, JSON.stringify(result), ttl);
  }

  async getCachedScan(key: string): Promise<any | null> {
    const data = await this.get(`scan:${key}`);
    return data ? JSON.parse(data) : null;
  }

  async invalidateScan(key: string): Promise<void> {
    await this.del(`scan:${key}`);
  }

  // Check if cache is available (Redis OR in-memory always available)
  isCacheAvailable(): boolean {
    return true; // in-memory is always available as fallback
  }

  isRedisCacheAvailable(): boolean {
    return this.isConnected;
  }

  getClient(): RedisClientType | null {
    return this.client;
  }

  isClientConnected(): boolean {
    return this.isConnected && !!this.client;
  }
}

export const cacheService = new CacheService();
