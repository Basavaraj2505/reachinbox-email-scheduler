import { Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { redis } from '../config/redis';
import { getQueueMetrics } from '../queues/email.queue';
import { senderPoolService } from '../services/senderPool.service';

class HealthController {
  public getHealth = async (_req: Request, res: Response): Promise<void> => {
    let dbStatus = 'ok';
    let redisStatus = 'ok';
    let queueMetrics = null;

    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch (err: any) {
      dbStatus = `error: ${err.message}`;
    }

    try {
      const pong = await redis.ping();
      if (pong !== 'PONG') {
        redisStatus = 'unexpected response';
      }
    } catch (err: any) {
      redisStatus = `error: ${err.message}`;
    }

    try {
      queueMetrics = await getQueueMetrics();
    } catch (err: any) {
      queueMetrics = { error: err.message };
    }

    const senders = senderPoolService.getAllSenders();
    const isHealthy = dbStatus === 'ok' && redisStatus === 'ok';

    res.status(isHealthy ? 200 : 503).json({
      status: isHealthy ? 'healthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
      services: {
        database: {
          type: 'PostgreSQL',
          status: dbStatus,
        },
        redis: {
          type: 'Redis AOF (Append-Only)',
          status: redisStatus,
        },
        bullmq: {
          queueName: 'email-send',
          metrics: queueMetrics,
        },
        smtpSenders: {
          count: senders.length,
          senders: senders.map((s) => ({ configKey: s.configKey, email: s.email })),
        },
      },
    });
  };
}

export const healthController = new HealthController();
