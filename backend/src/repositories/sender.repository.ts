import { Sender } from '@prisma/client';
import { prisma } from '../config/prisma';

class SenderRepository {
  public async findActiveSenders(): Promise<Sender[]> {
    return prisma.sender.findMany({
      where: { active: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  public async findByConfigKey(configKey: string): Promise<Sender | null> {
    return prisma.sender.findUnique({
      where: { configKey },
    });
  }

  public async findById(id: string): Promise<Sender | null> {
    return prisma.sender.findUnique({
      where: { id },
    });
  }
}

export const senderRepository = new SenderRepository();
