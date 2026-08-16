import { redis } from '../config/redis';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export interface RateLimitResult {
  allowed: boolean;
  currentCount: number;
  maxLimit: number;
  delayMsUntilNextWindow: number;
}

export interface MinDelayCheckResult {
  waitMs: number;
}

class RateLimiterService {
  /**
   * Generates the deterministic hourly window key string: YYYY-MM-DD-HH
   */
  public getHourWindowKey(date: Date = new Date()): string {
    const year = date.getUTCFullYear();
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const day = String(date.getUTCDate()).padStart(2, '0');
    const hour = String(date.getUTCHours()).padStart(2, '0');
    return `${year}-${month}-${day}-${hour}`;
  }

  /**
   * Calculates milliseconds until the next hour boundary (with 1.5 second safety buffer)
   */
  public getMsUntilNextHourWindow(date: Date = new Date()): number {
    const nextHour = new Date(date);
    nextHour.setUTCHours(nextHour.getUTCHours() + 1, 0, 0, 0);
    const diff = nextHour.getTime() - date.getTime();
    return Math.max(1000, diff + 1500); // 1.5s buffer into the next hour window
  }

  /**
   * Atomically increments and verifies the hourly send counter for a given sender.
   * Redis Key: email-rate:{senderConfigKey}:{YYYY-MM-DD-HH}
   */
  public async reserveHourlyQuota(
    senderConfigKey: string,
    maxLimit: number = env.MAX_EMAILS_PER_HOUR_PER_SENDER
  ): Promise<RateLimitResult> {
    const now = new Date();
    const windowKey = this.getHourWindowKey(now);
    const redisKey = `email-rate:${senderConfigKey}:${windowKey}`;
    const expireSeconds = 7200; // 2 hours TTL for cleanup

    // Atomic Redis Lua Script
    const luaScript = `
      local current = redis.call('INCR', KEYS[1])
      if current == 1 then
        redis.call('EXPIRE', KEYS[1], tonumber(ARGV[2]))
      end
      if current <= tonumber(ARGV[1]) then
        return { 1, current }
      else
        return { 0, current }
      end
    `;

    try {
      const result = (await redis.eval(
        luaScript,
        1,
        redisKey,
        maxLimit,
        expireSeconds
      )) as [number, number];

      const allowed = result[0] === 1;
      const currentCount = result[1];
      const delayMsUntilNextWindow = allowed ? 0 : this.getMsUntilNextHourWindow(now);

      if (!allowed) {
        logger.warn(
          {
            senderConfigKey,
            windowKey,
            currentCount,
            maxLimit,
            delayMsUntilNextWindow,
          },
          '⏳ Sender reached hourly rate limit. Rescheduling to next hour window.'
        );
      }

      return {
        allowed,
        currentCount,
        maxLimit,
        delayMsUntilNextWindow,
      };
    } catch (err) {
      logger.error({ err, senderConfigKey }, 'Error executing rate limiter Lua script');
      // In case of Redis script error, allow send with fallback to avoid stalling
      return {
        allowed: true,
        currentCount: 1,
        maxLimit,
        delayMsUntilNextWindow: 0,
      };
    }
  }

  /**
   * Minimum Inter-Email Delay Coordination across distributed workers.
   * Redis Key: sender:last_sent:{senderConfigKey}
   * Returns waitMs required before sending.
   */
  public async coordinateMinSendDelay(
    senderConfigKey: string,
    minDelayMs: number = env.MIN_DELAY_BETWEEN_EMAILS_MS
  ): Promise<MinDelayCheckResult> {
    if (minDelayMs <= 0) {
      return { waitMs: 0 };
    }

    const redisKey = `sender:last_sent:${senderConfigKey}`;
    const now = Date.now();

    // Atomic Lua script to check and update last sent timestamp
    const luaScript = `
      local lastSent = redis.call('GET', KEYS[1])
      local now = tonumber(ARGV[1])
      local minDelay = tonumber(ARGV[2])
      local waitMs = 0

      if lastSent then
        local lastTime = tonumber(lastSent)
        local elapsed = now - lastTime
        if elapsed < minDelay then
          waitMs = minDelay - elapsed
        end
      end

      -- Reserve the target send timestamp
      local targetTime = now + waitMs
      redis.call('SET', KEYS[1], tostring(targetTime), 'EX', 3600)
      return waitMs
    `;

    try {
      const waitMs = (await redis.eval(
        luaScript,
        1,
        redisKey,
        now,
        minDelayMs
      )) as number;

      return { waitMs: Number(waitMs) || 0 };
    } catch (err) {
      logger.error({ err, senderConfigKey }, 'Error executing min delay Lua script');
      return { waitMs: 0 };
    }
  }
}

export const rateLimiterService = new RateLimiterService();
