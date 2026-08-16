import Redis, { RedisOptions } from 'ioredis';
import { env } from './env';
import { logger } from '../utils/logger';

export const redisOptions: RedisOptions = {
  maxRetriesPerRequest: null, // Required by BullMQ
  enableReadyCheck: false,
  retryStrategy(times) {
    const delay = Math.min(times * 200, 2000);
    return delay;
  },
};

export const redis = new Redis(env.REDIS_URL, redisOptions);

redis.on('connect', () => {
  logger.info('🔴 Connected to Redis server');
});

redis.on('error', (err) => {
  logger.error({ err: err.message }, '❌ Redis connection error');
});

export function createRedisClient(): Redis {
  return new Redis(env.REDIS_URL, redisOptions);
}
