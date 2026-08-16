import { connectPrisma } from '../config/prisma';
import { senderPoolService } from '../services/senderPool.service';
import { createEmailWorker } from './email.worker';
import { logger } from '../utils/logger';

async function bootstrapWorker() {
  logger.info('🚀 Initializing ReachInbox BullMQ Worker Process...');
  try {
    await connectPrisma();
    await senderPoolService.initialize();

    const worker = createEmailWorker();

    const shutdown = async (signal: string) => {
      logger.info(`Received ${signal}. Gracefully shutting down worker...`);
      await worker.close();
      process.exit(0);
    };

    process.on('SIGTERM', () => shutdown('SIGTERM'));
    process.on('SIGINT', () => shutdown('SIGINT'));

    logger.info('✅ BullMQ Worker is running and ready for jobs.');
  } catch (error) {
    logger.error({ error }, '❌ Fatal error starting BullMQ worker');
    process.exit(1);
  }
}

bootstrapWorker();
