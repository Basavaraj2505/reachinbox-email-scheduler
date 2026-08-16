import dotenv from 'dotenv';
import path from 'path';
import { z } from 'zod';

// Load .env from backend directory first, then root workspace directory
dotenv.config({ path: path.resolve(process.cwd(), '.env'), override: true });
dotenv.config({ path: path.resolve(__dirname, '../../.env'), override: true });
dotenv.config({ path: path.resolve(process.cwd(), '../.env'), override: true });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.coerce.number().default(5000),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  DATABASE_URL: z.string().min(1, 'DATABASE_URL is required'),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  SESSION_SECRET: z.string().min(16).default('reachinbox_session_secure_secret_key_default_32chars'),
  
  // Google OAuth
  GOOGLE_CLIENT_ID: z.string().default(''),
  GOOGLE_CLIENT_SECRET: z.string().default(''),
  GOOGLE_CALLBACK_URL: z.string().default('http://localhost:5000/api/auth/google/callback'),
  
  // Dev Login Toggle
  ENABLE_DEV_LOGIN: z.preprocess((val) => val === 'true' || val === true, z.boolean()).default(true),
  
  // Worker & Rate Limiting Configurations
  WORKER_CONCURRENCY: z.coerce.number().min(1).max(50).default(5),
  JOB_ATTEMPTS: z.coerce.number().min(1).max(10).default(3),
  MIN_DELAY_BETWEEN_EMAILS_MS: z.coerce.number().min(0).default(2000),
  MAX_EMAILS_PER_HOUR_PER_SENDER: z.coerce.number().min(1).default(200),
  
  // Senders Configuration (JSON array of SMTP accounts)
  ETHEREAL_SENDERS_JSON: z.string().optional(),
});

const parsedEnv = envSchema.safeParse(process.env);

if (!parsedEnv.success) {
  console.error('❌ Invalid environment variables:', JSON.stringify(parsedEnv.error.format(), null, 2));
  process.exit(1);
}

export const env = parsedEnv.data;
