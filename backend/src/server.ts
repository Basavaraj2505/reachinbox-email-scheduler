import { createApp } from './app';
import { env } from './config/env';
import { connectPrisma } from './config/prisma';
import { senderPoolService } from './services/senderPool.service';
import { logger } from './utils/logger';

async function startServer() {
  try {
    logger.info('🚀 Bootstrapping ReachInbox Email Job Scheduler Server...');

    // 1. Connect to Database
    await connectPrisma();

    // 2. Initialize SMTP Sender Pool
    await senderPoolService.initialize();

    // 3. Create Express App
    const app = createApp();

    // 4. Start HTTP Server
    const server = app.listen(env.PORT, () => {
      logger.info(`✨ Server is actively listening on http://localhost:${env.PORT}`);
      logger.info(`🌍 Frontend URL configured: ${env.FRONTEND_URL}`);
      logger.info(`⚡ Rate Limiter: ${env.MAX_EMAILS_PER_HOUR_PER_SENDER} emails/hr per sender`);
      logger.info(`⏱️ Min Delay: ${env.MIN_DELAY_BETWEEN_EMAILS_MS}ms between sends`);
    });

    // Graceful Shutdown
    const gracefulShutdown = (signal: string) => {
      logger.info(`Received ${signal}. Gracefully terminating HTTP server...`);
      server.close(() => {
        logger.info('HTTP server closed cleanly.');
        process.exit(0);
      });
    };

    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  } catch (error) {
    logger.error({ error }, '❌ Fatal error occurred during server startup');
    process.exit(1);
  }
}

startServer();
