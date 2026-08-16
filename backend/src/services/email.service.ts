import { v4 as uuidv4 } from 'uuid';
import { Prisma } from '@prisma/client';
import { emailRepository } from '../repositories/email.repository';
import { addEmailJobToQueue } from '../queues/email.queue';
import { isValidEmail, normalizeEmail } from '../utils/emailValidator';
import { env } from '../config/env';
import { ScheduleEmailInput } from '../types';
import { logger } from '../utils/logger';

export interface ScheduleResult {
  scheduledCount: number;
  startTime: string;
  estimatedEndTime: string;
  delayBetweenEmailsMs: number;
  emails: Array<{
    id: string;
    recipientEmail: string;
    scheduledAt: Date;
    bullmqJobId: string;
  }>;
}

class EmailService {
  public async scheduleEmails(
    userId: string,
    input: ScheduleEmailInput
  ): Promise<ScheduleResult> {
    const { subject, body, recipients, startTime } = input;
    const delayBetweenEmailsMs =
      input.delayBetweenEmails !== undefined && input.delayBetweenEmails >= 0
        ? input.delayBetweenEmails
        : env.MIN_DELAY_BETWEEN_EMAILS_MS;

    // 1. Validation
    if (!subject || subject.trim().length === 0) {
      throw new Error('Email subject is required');
    }
    if (!body || body.trim().length === 0) {
      throw new Error('Email body is required');
    }
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      throw new Error('At least one valid recipient is required');
    }

    const startDate = new Date(startTime);
    if (isNaN(startDate.getTime())) {
      throw new Error('Invalid startTime format');
    }

    const now = Date.now();
    // Allow up to 60 seconds clock skew in the past for immediate scheduling
    const initialStartTimestamp = Math.max(now, startDate.getTime());

    // 2. Validate and deduplicate recipients
    const uniqueRecipients: string[] = [];
    const seen = new Set<string>();

    for (const rawEmail of recipients) {
      if (isValidEmail(rawEmail)) {
        const normalized = normalizeEmail(rawEmail);
        if (!seen.has(normalized)) {
          seen.add(normalized);
          uniqueRecipients.push(normalized);
        }
      }
    }

    if (uniqueRecipients.length === 0) {
      throw new Error('No valid email recipients provided after validation');
    }

    logger.info(
      {
        userId,
        recipientCount: uniqueRecipients.length,
        startTime: new Date(initialStartTimestamp).toISOString(),
        delayBetweenEmailsMs,
      },
      '📅 Scheduling batch of emails via BullMQ delayed jobs'
    );

    // 3. Prepare Email records with staggered scheduledAt timestamps
    const emailRecordsToInsert: Prisma.EmailCreateManyInput[] = [];
    const scheduledMeta: Array<{
      id: string;
      recipientEmail: string;
      scheduledAt: Date;
      delayMs: number;
    }> = [];

    uniqueRecipients.forEach((recipientEmail, index) => {
      const emailId = uuidv4();
      const targetSendTimestamp = initialStartTimestamp + index * delayBetweenEmailsMs;
      const scheduledAt = new Date(targetSendTimestamp);
      const delayMs = Math.max(0, targetSendTimestamp - now);

      emailRecordsToInsert.push({
        id: emailId,
        userId,
        recipientEmail,
        subject,
        body,
        scheduledAt,
        status: 'SCHEDULED',
      });

      scheduledMeta.push({
        id: emailId,
        recipientEmail,
        scheduledAt,
        delayMs,
      });
    });

    // 4. Persist Email records in PostgreSQL first
    await emailRepository.createBatch(emailRecordsToInsert);

    // 5. Create persistent BullMQ delayed jobs in Redis
    const scheduledEmailsResult: Array<{
      id: string;
      recipientEmail: string;
      scheduledAt: Date;
      bullmqJobId: string;
    }> = [];

    for (const item of scheduledMeta) {
      const bullmqJobId = await addEmailJobToQueue(
        {
          emailId: item.id,
          userId,
          recipientEmail: item.recipientEmail,
          subject,
          body,
          scheduledAt: item.scheduledAt.toISOString(),
        },
        item.delayMs
      );

      // Persist BullMQ Job ID in PostgreSQL
      await emailRepository.updateJobId(item.id, bullmqJobId);

      scheduledEmailsResult.push({
        id: item.id,
        recipientEmail: item.recipientEmail,
        scheduledAt: item.scheduledAt,
        bullmqJobId,
      });
    }

    const estimatedEndTimestamp =
      initialStartTimestamp + (uniqueRecipients.length - 1) * delayBetweenEmailsMs;

    return {
      scheduledCount: scheduledEmailsResult.length,
      startTime: new Date(initialStartTimestamp).toISOString(),
      estimatedEndTime: new Date(estimatedEndTimestamp).toISOString(),
      delayBetweenEmailsMs,
      emails: scheduledEmailsResult,
    };
  }

  public async getScheduledEmails(userId: string, page: number = 1, limit: number = 50) {
    return emailRepository.findScheduled(userId, page, limit);
  }

  public async getSentEmails(userId: string, page: number = 1, limit: number = 50) {
    return emailRepository.findSent(userId, page, limit);
  }

  public async getEmailById(emailId: string) {
    return emailRepository.findById(emailId);
  }

  public async getEmailStats(userId: string) {
    return emailRepository.getStats(userId);
  }
}

export const emailService = new EmailService();
