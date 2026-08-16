export interface SenderConfig {
  configKey: string;
  name: string;
  email: string;
  host: string;
  port: number;
  user: string;
  pass: string;
  secure?: boolean;
}

export interface EmailJobData {
  emailId: string;
  userId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  scheduledAt: string;
  senderId?: string;
}

export interface ScheduleEmailInput {
  subject: string;
  body: string;
  recipients: string[];
  startTime: string; // ISO 8601 string
  delayBetweenEmails?: number; // in milliseconds
  hourlyLimit?: number; // optional custom limit
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  googleId: string;
}

export interface RateLimitCheckResult {
  allowed: boolean;
  currentCount: number;
  maxLimit: number;
  resetTimeMs: number; // time until next hour window
}

export interface EmailStats {
  total: number;
  scheduled: number;
  processing: number;
  sent: number;
  failed: number;
}
