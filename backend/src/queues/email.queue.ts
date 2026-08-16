import { Queue } from 'bullmq';
import { redisOptions } from '../config/redis';
import { env } from '../config/env';
import { EmailJobData } from '../types';
import { logger } from '../utils/logger';

export const EMAIL_QUEUE_NAME = 'email-send';

export const emailQueue = new Queue<EmailJobData>(EMAIL_QUEUE_NAME, {
  connection: redisOptions,
  defaultJobOptions: {
    attempts: env.JOB_ATTEMPTS,
    backoff: {
      type: 'exponential',
      delay: 5000,
    },
    removeOnComplete: false,
    removeOnFail: false,
  },
});

export async function addEmailJobToQueue(
  jobData: EmailJobData,
  delayMs: number
): Promise<string> {
  const jobId = `email-${jobData.emailId}`;

  const job = await emailQueue.add('send-email', jobData, {
    jobId,
    delay: Math.max(0, delayMs),
    removeOnComplete: false,
    removeOnFail: false,
  });

  logger.info(
    {
      jobId: job.id,
      emailId: jobData.emailId,
      recipient: jobData.recipientEmail,
      delayMs,
      targetTime: new Date(Date.now() + delayMs).toISOString(),
    },
    '📥 Delayed email job enqueued in BullMQ (backed by persistent Redis)'
  );

  return job.id as string;
}

export async function getQueueMetrics() {
  const [waiting, active, delayed, completed, failed] = await Promise.all([
    emailQueue.getWaitingCount(),
    emailQueue.getActiveCount(),
    emailQueue.getDelayedCount(),
    emailQueue.getCompletedCount(),
    emailQueue.getFailedCount(),
  ]);

  return { waiting, active, delayed, completed, failed };
}
