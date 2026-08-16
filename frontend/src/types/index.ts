export type EmailStatus = 'SCHEDULED' | 'PROCESSING' | 'SENT' | 'FAILED';

export interface User {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  googleId: string;
}

export interface Sender {
  id: string;
  name: string;
  email: string;
  configKey: string;
  active: boolean;
  createdAt: string;
}

export interface Email {
  id: string;
  userId: string;
  recipientEmail: string;
  subject: string;
  body: string;
  scheduledAt: string;
  status: EmailStatus;
  senderId: string | null;
  sender?: Sender | null;
  bullmqJobId: string | null;
  sentAt: string | null;
  failedAt: string | null;
  errorMessage: string | null;
  attemptCount: number;
  providerMessageId: string | null;
  previewUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EmailStats {
  total: number;
  scheduled: number;
  processing: number;
  sent: number;
  failed: number;
  activeSendersCount?: number;
  senders?: Array<{ configKey: string; name: string; email: string }>;
}

export interface ScheduleRequest {
  subject: string;
  body: string;
  recipients: string[];
  startTime: string;
  delayBetweenEmails?: number;
  hourlyLimit?: number;
}

export interface ScheduleResponse {
  scheduledCount: number;
  startTime: string;
  estimatedEndTime: string;
  delayBetweenEmailsMs: number;
  emails: Array<{
    id: string;
    recipientEmail: string;
    scheduledAt: string;
    bullmqJobId: string;
  }>;
}

export interface Pagination {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  user?: User;
  error?: string;
  message?: string;
  details?: any;
}
