import { PrismaClient } from '@prisma/client';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const prisma = new PrismaClient();

async function main() {
  console.log('🌱 Starting database seed...');

  // 1. Seed Senders (Safe metadata only, no SMTP passwords in DB)
  let sendersConfig: Array<{ name: string; email: string; configKey: string }> = [];

  try {
    const rawSenders = process.env.ETHEREAL_SENDERS_JSON;
    if (rawSenders) {
      const parsed = JSON.parse(rawSenders);
      sendersConfig = parsed.map((s: any) => ({
        name: s.name || 'Ethereal Sender',
        email: s.email || 'sender@ethereal.email',
        configKey: s.configKey || 'sender_primary',
      }));
    }
  } catch (err) {
    console.warn('Could not parse ETHEREAL_SENDERS_JSON for seeding, using fallback defaults.');
  }

  if (sendersConfig.length === 0) {
    sendersConfig = [
      {
        name: 'ReachInbox Primary Sender',
        email: 'reachinbox.primary@ethereal.email',
        configKey: 'sender_primary',
      },
      {
        name: 'ReachInbox Secondary Sender',
        email: 'reachinbox.secondary@ethereal.email',
        configKey: 'sender_secondary',
      },
    ];
  }

  for (const sender of sendersConfig) {
    await prisma.sender.upsert({
      where: { configKey: sender.configKey },
      update: {
        name: sender.name,
        email: sender.email,
        active: true,
      },
      create: {
        name: sender.name,
        email: sender.email,
        configKey: sender.configKey,
        active: true,
      },
    });
    console.log(`✓ Sender registered: ${sender.name} (${sender.email}) [configKey: ${sender.configKey}]`);
  }

  // 2. Seed a default developer User for local testing
  const devUser = await prisma.user.upsert({
    where: { email: 'developer@reachinbox.ai' },
    update: {
      name: 'ReachInbox Developer',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
    create: {
      googleId: 'dev-google-id-12345',
      email: 'developer@reachinbox.ai',
      name: 'ReachInbox Developer',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    },
  });

  console.log(`✓ Dev user ready: ${devUser.name} (${devUser.email})`);
  console.log('✅ Database seeding completed successfully.');
}

main()
  .catch((e) => {
    console.error('❌ Seeding error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
