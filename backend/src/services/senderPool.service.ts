import nodemailer, { Transporter } from 'nodemailer';
import { env } from '../config/env';
import { prisma } from '../config/prisma';
import { SenderConfig } from '../types';
import { logger } from '../utils/logger';

class SenderPoolService {
  private senders: Map<string, SenderConfig> = new Map();
  private transporters: Map<string, Transporter> = new Map();
  private senderKeys: string[] = [];
  private roundRobinIndex = 0;
  private isInitialized = false;

  public async initialize(): Promise<void> {
    if (this.isInitialized) return;

    logger.info('📧 Initializing SMTP Sender Pool...');
    let rawConfigs: any[] = [];

    if (env.ETHEREAL_SENDERS_JSON) {
      try {
        rawConfigs = JSON.parse(env.ETHEREAL_SENDERS_JSON);
      } catch (err) {
        logger.warn('Failed to parse ETHEREAL_SENDERS_JSON, will generate dynamic Ethereal test senders');
      }
    }

    // If no valid senders in env or dummy user/pass, generate real Ethereal test accounts
    if (!rawConfigs.length || rawConfigs.some(c => c.user === 'primary_user' || !c.pass)) {
      logger.info('Generating real Ethereal SMTP test accounts for dynamic sender pool...');
      try {
        const testAccount1 = await nodemailer.createTestAccount();
        const testAccount2 = await nodemailer.createTestAccount();

        rawConfigs = [
          {
            configKey: 'ethereal_sender_alpha',
            name: 'ReachInbox Dispatch Alpha',
            email: testAccount1.user,
            host: testAccount1.smtp.host,
            port: testAccount1.smtp.port,
            user: testAccount1.user,
            pass: testAccount1.pass,
            secure: testAccount1.smtp.secure,
          },
          {
            configKey: 'ethereal_sender_beta',
            name: 'ReachInbox Dispatch Beta',
            email: testAccount2.user,
            host: testAccount2.smtp.host,
            port: testAccount2.smtp.port,
            user: testAccount2.user,
            pass: testAccount2.pass,
            secure: testAccount2.smtp.secure,
          },
        ];
        logger.info(`✓ Generated Ethereal Sender Alpha: ${testAccount1.user}`);
        logger.info(`✓ Generated Ethereal Sender Beta: ${testAccount2.user}`);
      } catch (etherealErr) {
        logger.error({ etherealErr }, 'Error creating dynamic Ethereal accounts, using fallback config');
      }
    }

    for (const config of rawConfigs) {
      const senderConfig: SenderConfig = {
        configKey: config.configKey || `sender_${config.user}`,
        name: config.name || 'ReachInbox Sender',
        email: config.email || config.user,
        host: config.host || 'smtp.ethereal.email',
        port: config.port || 587,
        user: config.user,
        pass: config.pass,
        secure: config.secure || false,
      };

      this.senders.set(senderConfig.configKey, senderConfig);
      this.senderKeys.push(senderConfig.configKey);

      // Create transporter
      const transporter = nodemailer.createTransport({
        host: senderConfig.host,
        port: senderConfig.port,
        secure: senderConfig.secure,
        auth: {
          user: senderConfig.user,
          pass: senderConfig.pass,
        },
      });
      this.transporters.set(senderConfig.configKey, transporter);

      // Sync metadata with PostgreSQL (NO SECRETS IN DB!)
      try {
        await prisma.sender.upsert({
          where: { configKey: senderConfig.configKey },
          update: {
            name: senderConfig.name,
            email: senderConfig.email,
            active: true,
          },
          create: {
            name: senderConfig.name,
            email: senderConfig.email,
            configKey: senderConfig.configKey,
            active: true,
          },
        });
      } catch (dbErr) {
        logger.warn({ dbErr }, `Could not upsert sender ${senderConfig.configKey} in DB on startup`);
      }
    }

    this.isInitialized = true;
    logger.info(`✓ Sender Pool initialized with ${this.senders.size} active sender(s)`);
  }

  /**
   * Deterministic round-robin sender selection across active senders
   */
  public async getNextSender(): Promise<{ config: SenderConfig; dbSenderId: string }> {
    if (!this.isInitialized || this.senderKeys.length === 0) {
      await this.initialize();
    }

    if (this.senderKeys.length === 0) {
      throw new Error('No active SMTP senders available in pool');
    }

    const key = this.senderKeys[this.roundRobinIndex % this.senderKeys.length];
    this.roundRobinIndex++;

    const config = this.senders.get(key);
    if (!config) {
      throw new Error(`Sender configuration not found for key: ${key}`);
    }

    // Retrieve sender ID from DB
    const dbSender = await prisma.sender.findUnique({
      where: { configKey: key },
    });

    const dbSenderId = dbSender ? dbSender.id : key;
    return { config, dbSenderId };
  }

  public getTransporter(configKey: string): Transporter | undefined {
    return this.transporters.get(configKey);
  }

  public getSenderConfig(configKey: string): SenderConfig | undefined {
    return this.senders.get(configKey);
  }

  public getAllSenders(): Array<{ configKey: string; name: string; email: string }> {
    return Array.from(this.senders.values()).map(s => ({
      configKey: s.configKey,
      name: s.name,
      email: s.email,
    }));
  }
}

export const senderPoolService = new SenderPoolService();
