import { api } from './api';
import { User, ApiResponse } from '../types';

export const authService = {
  async getMe(): Promise<User | null> {
    try {
      const response = await api.get<ApiResponse>('/auth/me');
      return response.data.user || null;
    } catch {
      return null;
    }
  },

  async logout(): Promise<void> {
    await api.post('/auth/logout');
  },

  async devLogin(email?: string): Promise<User> {
    const response = await api.post<ApiResponse>('/auth/dev-login', {
      email: email || 'developer@reachinbox.ai',
    });
    return response.data.user!;
  },

  getGoogleLoginUrl(): string {
    return '/api/auth/google';
  },
};
