import { api } from './api';
import {
  Email,
  EmailStats,
  ScheduleRequest,
  ScheduleResponse,
  Pagination,
  ApiResponse,
} from '../types';

export const emailService = {
  async scheduleEmails(data: ScheduleRequest): Promise<ScheduleResponse> {
    const response = await api.post<ApiResponse<ScheduleResponse>>('/emails/schedule', data);
    return response.data.data!;
  },

  async getScheduled(
    page: number = 1,
    limit: number = 50
  ): Promise<{ emails: Email[]; pagination: Pagination }> {
    const response = await api.get<
      ApiResponse<{ emails: Email[]; pagination: Pagination }>
    >(`/emails/scheduled?page=${page}&limit=${limit}`);
    return response.data.data!;
  },

  async getSent(
    page: number = 1,
    limit: number = 50
  ): Promise<{ emails: Email[]; pagination: Pagination }> {
    const response = await api.get<
      ApiResponse<{ emails: Email[]; pagination: Pagination }>
    >(`/emails/sent?page=${page}&limit=${limit}`);
    return response.data.data!;
  },

  async getEmailById(id: string): Promise<Email> {
    const response = await api.get<ApiResponse<Email>>(`/emails/${id}`);
    return response.data.data!;
  },

  async getStats(): Promise<EmailStats> {
    const response = await api.get<ApiResponse<EmailStats>>('/emails/stats');
    return response.data.data!;
  },

  async parseRecipients(content: string): Promise<{
    validEmails: string[];
    invalidEntries: string[];
    totalExtracted: number;
    duplicateCount: number;
  }> {
    const response = await api.post<
      ApiResponse<{
        validEmails: string[];
        invalidEntries: string[];
        totalExtracted: number;
        duplicateCount: number;
      }>
    >('/emails/parse-recipients', { content });
    return response.data.data!;
  },
};
