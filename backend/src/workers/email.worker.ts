import { Worker, Job } from 'bullmq';
import { redisOptions } from '../config/redis';
import { env } from '../config/env';
import { EMAIL_QUEUE_NAME, emailQueue } from '../queues/email.queue';
import { EmailJobData } from '../types';
import { emailRepository } from '../repositories/email.repository';
import { senderPoolService } from '../services/senderPool.service';
import { rateLimiterService } from '../services/rateLimiter.service';
import { smtpService } from '../services/smtp.service';
import { logger } from '../utils/logger';

export async function processEmailJob(job: Job<EmailJobData>): Promise<void> {
  const { emailId, recipientEmail, subject, body } = job.data;
  logger.info({ jobId: job.id, emailId, recipientEmail }, '⚙️ Processing BullMQ email job...');

  // 1. Idempotency Check: Atomically claim email in PostgreSQL (SCHEDULED -> PROCESSING)
  const claimedEmail = await emailRepository.claimForProcessing(emailId);
  if (!claimedEmail) {
    logger.warn(
      { jobId: job.id, emailId },
      '⚠️ Job skipped: Email already claimed, in processing, or already sent by another worker.'
    );
    return;
  }

  try {
    // 2. Select Next Active SMTP Sender via Round-Robin Pool
    const { config: senderConfig, dbSenderId } = await senderPoolService.getNextSender();

    // 3. Hourly Rate Limit Check (Redis Fixed Hourly Window: email-rate:{senderConfigKey}:{YYYY-MM-DD-HH})
    const rateLimit = await rateLimiterService.reserveHourlyQuota(
      senderConfig.configKey,
      env.MAX_EMAILS_PER_HOUR_PER_SENDER
    );

    if (!rateLimit.allowed) {
      // Limit exceeded: Reschedule the job to the next hour window rather than dropping or failing it
      const nextWindowTime = new Date(Date.now() + rateLimit.delayMsUntilNextWindow);
      logger.warn(
        {
          emailId,
          sender: senderConfig.email,
          rescheduledTo: nextWindowTime.toISOString(),
          delayMs: rateLimit.delayMsUntilNextWindow,
        },
        '⏳ Hourly rate limit reached for sender. Rescheduling BullMQ job to next hour window.'
      );

      // Revert status to SCHEDULED in DB
      await emailRepository.resetToScheduled(emailId, nextWindowTime);

      // Add delayed job for next window
      await emailQueue.add('send-email', job.data, {
        delay: rateLimit.delayMsUntilNextWindow,
        removeOnComplete: false,
        removeOnFail: false,
      });

      return;
    }

    // 4. Minimum Inter-Email Delay Coordination (Redis-backed coordination across distributed workers)
    const minDelayCheck = await rateLimiterService.coordinateMinSendDelay(
      senderConfig.configKey,
      env.MIN_DELAY_BETWEEN_EMAILS_MS
    );

    if (minDelayCheck.waitMs > 0) {
      logger.info(
        { sender: senderConfig.email, waitMs: minDelayCheck.waitMs },
        '⏱️ Throttling send to respect distributed minimum inter-email delay...'
      );
      await new Promise((resolve) => setTimeout(resolve, minDelayCheck.waitMs));
    }

    // 5. Dispatch Email via SMTP (Nodemailer + Ethereal)
    const result = await smtpService.sendEmail({
      senderConfig,
      to: recipientEmail,
      subject,
      body,
    });

    // 6. Update PostgreSQL state to SENT
    await emailRepository.markSent(
      emailId,
      dbSenderId,
      result.messageId,
      result.previewUrl
    );

    logger.info(
      {
        emailId,
        recipientEmail,
        senderId: dbSenderId,
        messageId: result.messageId,
        previewUrl: result.previewUrl,
      },
      '✅ Email successfully sent and state persisted as SENT.'
    );
  } catch (error: any) {
    logger.error(
      {
        err: error.message,
        stack: error.stack,
        emailId,
        attemptsMade: job.attemptsMade,
        maxAttempts: job.opts.attempts,
      },
      '❌ Error sending email'
    );

    // If max retry attempts reached, mark as permanently FAILED in PostgreSQL
    if (job.attemptsMade + 1 >= (job.opts.attempts || env.JOB_ATTEMPTS)) {
      await emailRepository.markFailed(
        emailId,
        error.message || 'Unknown SMTP dispatch error after retry exhaustion'
      );
    }

    throw error; // Let BullMQ apply exponential backoff retry
  }
}

export function createEmailWorker(concurrency: number = env.WORKER_CONCURRENCY): Worker<EmailJobData> {
  logger.info(`🚀 Starting BullMQ Email Worker with concurrency: ${concurrency}`);

  const worker = new Worker<EmailJobData>(EMAIL_QUEUE_NAME, processEmailJob, {
    connection: redisOptions,
    concurrency,
    limiter: {
      max: 100,
      duration: 1000,
    },
  });

  worker.on('completed', (job) => {
    logger.info({ jobId: job.id }, '🎉 BullMQ job completed successfully');
  });

  worker.on('failed', (job, err) => {
    logger.error({ jobId: job?.id, err: err.message }, '💥 BullMQ job failed');
  });

  worker.on('error', (err) => {
    logger.error({ err: err.message }, '💥 BullMQ Worker internal error');
  });

  return worker;
}
