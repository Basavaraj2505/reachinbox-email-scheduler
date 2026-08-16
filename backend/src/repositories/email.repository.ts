import { Prisma, EmailStatus, Email } from '@prisma/client';
import { prisma } from '../config/prisma';
import { EmailStats } from '../types';

class EmailRepository {
  /**
   * Batch creates Email records in PostgreSQL within a transaction
   */
  public async createBatch(emails: Prisma.EmailCreateManyInput[]): Promise<Email[]> {
    return prisma.$transaction(async (tx) => {
      // Prisma createMany does not return records in all PostgreSQL versions,
      // so we use create inside transaction or createMany and query
      await tx.email.createMany({
        data: emails,
      });

      const emailIds = emails.map((e) => e.id as string);
      return tx.email.findMany({
        where: { id: { in: emailIds } },
        orderBy: { scheduledAt: 'asc' },
      });
    });
  }

  /**
   * Idempotent Atomic State Claim:
   * Transitions state from SCHEDULED -> PROCESSING only if current status is SCHEDULED.
   * If another worker process claimed it, this returns null.
   */
  public async claimForProcessing(emailId: string): Promise<Email | null> {
    const updated = await prisma.$executeRaw`
      UPDATE "Email"
      SET "status" = 'PROCESSING'::"EmailStatus",
          "attemptCount" = "attemptCount" + 1,
          "updatedAt" = NOW()
      WHERE "id" = ${emailId} AND "status" = 'SCHEDULED'::"EmailStatus";
    `;

    if (updated !== 1) {
      return null;
    }

    return prisma.email.findUnique({
      where: { id: emailId },
      include: { sender: true },
    });
  }

  /**
   * Updates BullMQ Job ID after queue insertion
   */
  public async updateJobId(emailId: string, bullmqJobId: string): Promise<void> {
    await prisma.email.update({
      where: { id: emailId },
      data: { bullmqJobId },
    });
  }

  /**
   * Resets status back to SCHEDULED if rate-limited or deferred
   */
  public async resetToScheduled(emailId: string, nextScheduledAt: Date): Promise<void> {
    await prisma.email.update({
      where: { id: emailId },
      data: {
        status: EmailStatus.SCHEDULED,
        scheduledAt: nextScheduledAt,
      },
    });
  }

  /**
   * Marks email as successfully SENT
   */
  public async markSent(
    emailId: string,
    senderId: string,
    providerMessageId: string,
    previewUrl?: string | null
  ): Promise<Email> {
    return prisma.email.update({
      where: { id: emailId },
      data: {
        status: EmailStatus.SENT,
        senderId,
        providerMessageId,
        previewUrl,
        sentAt: new Date(),
        errorMessage: null,
      },
    });
  }

  /**
   * Marks email as FAILED
   */
  public async markFailed(emailId: string, errorMessage: string): Promise<Email> {
    return prisma.email.update({
      where: { id: emailId },
      data: {
        status: EmailStatus.FAILED,
        failedAt: new Date(),
        errorMessage,
      },
    });
  }

  public async findById(id: string): Promise<Email | null> {
    return prisma.email.findUnique({
      where: { id },
      include: {
        sender: true,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  public async findScheduled(
    userId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ emails: Email[]; total: number }> {
    const skip = (page - 1) * limit;
    const where: Prisma.EmailWhereInput = {
      userId,
      status: { in: [EmailStatus.SCHEDULED, EmailStatus.PROCESSING] },
    };

    const [emails, total] = await Promise.all([
      prisma.email.findMany({
        where,
        orderBy: { scheduledAt: 'asc' },
        skip,
        take: limit,
        include: { sender: true },
      }),
      prisma.email.count({ where }),
    ]);

    return { emails, total };
  }

  public async findSent(
    userId: string,
    page: number = 1,
    limit: number = 50
  ): Promise<{ emails: Email[]; total: number }> {
    const skip = (page - 1) * limit;
    const where: Prisma.EmailWhereInput = {
      userId,
      status: { in: [EmailStatus.SENT, EmailStatus.FAILED] },
    };

    const [emails, total] = await Promise.all([
      prisma.email.findMany({
        where,
        orderBy: { sentAt: 'desc' },
        skip,
        take: limit,
        include: { sender: true },
      }),
      prisma.email.count({ where }),
    ]);

    return { emails, total };
  }

  public async getStats(userId: string): Promise<EmailStats> {
    const counts = await prisma.email.groupBy({
      by: ['status'],
      where: { userId },
      _count: { status: true },
    });

    let scheduled = 0;
    let processing = 0;
    let sent = 0;
    let failed = 0;

    for (const c of counts) {
      if (c.status === EmailStatus.SCHEDULED) scheduled = c._count.status;
      if (c.status === EmailStatus.PROCESSING) processing = c._count.status;
      if (c.status === EmailStatus.SENT) sent = c._count.status;
      if (c.status === EmailStatus.FAILED) failed = c._count.status;
    }

    return {
      total: scheduled + processing + sent + failed,
      scheduled,
      processing,
      sent,
      failed,
    };
  }
}

export const emailRepository = new EmailRepository();
